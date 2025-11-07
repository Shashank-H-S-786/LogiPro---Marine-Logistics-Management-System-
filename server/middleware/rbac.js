const jwt = require('jsonwebtoken');
const rbacConfig = require('../../rbac-config.json');

/**
 * RBAC Middleware for Port Management System
 * Validates user roles and permissions for database operations
 */

class RBACMiddleware {
    constructor(db) {
        this.db = db;
        this.roles = rbacConfig.roles;
        this.config = rbacConfig.middleware_config;
    }

    /**
     * Main RBAC middleware function
     */
    authorize(requiredTable, requiredAction = 'READ') {
        return async (req, res, next) => {
            try {
                // Extract JWT token
                const token = this.extractToken(req);
                if (!token) {
                    return res.status(401).json({ error: 'Authentication required' });
                }

                // Verify and decode token
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const userRole = decoded[this.config.jwt_claim];

                if (!userRole) {
                    return res.status(403).json({ error: 'No role assigned' });
                }

                // Check role permissions
                const hasPermission = this.checkPermission(userRole, requiredTable, requiredAction);
                if (!hasPermission) {
                    await this.logUnauthorizedAccess(decoded.userId, userRole, requiredTable, requiredAction, req);
                    return res.status(403).json({ 
                        error: 'Insufficient permissions',
                        required: `${requiredAction} access to ${requiredTable}`,
                        userRole: userRole
                    });
                }

                // Add user info to request
                req.user = {
                    id: decoded.userId,
                    username: decoded.username,
                    role: userRole,
                    roleLevel: this.roles[userRole]?.level || 0
                };

                // Log successful access if audit is enabled
                if (this.config.audit_actions) {
                    await this.logAccess(decoded.userId, userRole, requiredTable, requiredAction, req);
                }

                next();
            } catch (error) {
                if (error.name === 'TokenExpiredError') {
                    return res.status(401).json({ error: 'Token expired' });
                }
                if (error.name === 'JsonWebTokenError') {
                    return res.status(401).json({ error: 'Invalid token' });
                }
                console.error('RBAC Middleware Error:', error);
                return res.status(500).json({ error: 'Authorization error' });
            }
        };
    }

    /**
     * Check if role has permission for specific table and action
     */
    checkPermission(roleName, tableName, action) {
        const role = this.roles[roleName];
        if (!role) return false;

        // Admin has full access
        if (roleName === 'admin') return true;

        const tablePermissions = role.tables[tableName];
        if (!tablePermissions) return false;

        return tablePermissions.includes(action.toUpperCase());
    }

    /**
     * Extract JWT token from request headers
     */
    extractToken(req) {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            return authHeader.substring(7);
        }
        return null;
    }

    /**
     * Check if user can access specific endpoint
     */
    checkEndpointAccess(roleName, endpoint) {
        const role = this.roles[roleName];
        if (!role) return false;

        // Admin has access to all endpoints
        if (roleName === 'admin') return true;

        return role.endpoints.some(allowedEndpoint => {
            if (allowedEndpoint === '*') return true;
            if (allowedEndpoint.includes('*')) {
                const pattern = allowedEndpoint.replace(/\*/g, '.*');
                return new RegExp(`^${pattern}$`).test(endpoint);
            }
            return allowedEndpoint === endpoint;
        });
    }

    /**
     * Middleware for endpoint-based authorization
     */
    authorizeEndpoint() {
        return async (req, res, next) => {
            try {
                const token = this.extractToken(req);
                if (!token) {
                    return res.status(401).json({ error: 'Authentication required' });
                }

                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const userRole = decoded[this.config.jwt_claim];
                const endpoint = req.path;

                // Special restrictions for Port Authority
                if (userRole === 'port_authority') {
                    const restrictedPaths = [
                        '/api/invoices',
                        '/api/payments',
                        '/api/finance',
                        '/api/admin',
                        '/api/users'
                    ];
                    
                    if (restrictedPaths.some(path => endpoint.startsWith(path))) {
                        return res.status(403).json({ 
                            error: 'Access denied - Port Authority cannot access financial or admin endpoints',
                            endpoint: endpoint,
                            userRole: userRole
                        });
                    }
                }

                if (!this.checkEndpointAccess(userRole, endpoint)) {
                    return res.status(403).json({ 
                        error: 'Endpoint access denied',
                        endpoint: endpoint,
                        userRole: userRole
                    });
                }

                req.user = {
                    id: decoded.userId,
                    username: decoded.username,
                    role: userRole,
                    roleLevel: this.roles[userRole]?.level || 0
                };

                next();
            } catch (error) {
                console.error('Endpoint Authorization Error:', error);
                return res.status(500).json({ error: 'Authorization error' });
            }
        };
    }

    /**
     * Log successful access for audit trail
     */
    async logAccess(userId, roleName, tableName, action, req) {
        try {
            const query = `
                CALL LogRBACAction(?, ?, ?, NULL, ?, ?)
            `;
            await this.db.execute(query, [
                userId,
                `${action}_${tableName}`,
                tableName,
                req.ip,
                req.get('User-Agent')
            ]);
        } catch (error) {
            console.error('Failed to log access:', error);
        }
    }

    /**
     * Log unauthorized access attempts
     */
    async logUnauthorizedAccess(userId, roleName, tableName, action, req) {
        try {
            const query = `
                INSERT INTO rbac_audit_log (user_id, role_name, action, table_name, ip_address, user_agent)
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            await this.db.execute(query, [
                userId,
                roleName,
                `UNAUTHORIZED_${action}_${tableName}`,
                tableName,
                req.ip,
                req.get('User-Agent')
            ]);
        } catch (error) {
            console.error('Failed to log unauthorized access:', error);
        }
    }

    /**
     * Get user permissions for frontend
     */
    async getUserPermissions(userId) {
        try {
            const query = `
                SELECT table_name, can_create, can_read, can_update, can_delete, role_name, role_level
                FROM user_permissions 
                WHERE user_id = ?
            `;
            const [rows] = await this.db.execute(query, [userId]);
            return rows;
        } catch (error) {
            console.error('Failed to get user permissions:', error);
            return [];
        }
    }

    /**
     * Middleware to add user permissions to response
     */
    addPermissionsToResponse() {
        return async (req, res, next) => {
            if (req.user && req.user.id) {
                req.userPermissions = await this.getUserPermissions(req.user.id);
            }
            next();
        };
    }
}

module.exports = RBACMiddleware;