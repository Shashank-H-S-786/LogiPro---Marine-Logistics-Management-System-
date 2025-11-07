import React, { useState } from "react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Spinner from "../components/ui/Spinner";
import DeliveryMap from "../components/DeliveryMap";
import { trackingAPI } from "../services/api";
import { TrackingDetails } from "../types";
import {
  MapPin,
  Calendar,
  Ship,
  Container,
  Package,
  Search,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

const Tracking: React.FC = () => {
  const [bookingId, setBookingId] = useState("");
  const [loading, setLoading] = useState(false);
  const [trackingDetails, setTrackingDetails] =
    useState<TrackingDetails | null>(null);

  const handleTrackShipment = async () => {
    if (!bookingId.trim()) {
      toast.error("Please enter a booking ID");
      return;
    }

    try {
      setLoading(true);
      const response = await trackingAPI.trackShipment(parseInt(bookingId));

      if (response.success) {
        setTrackingDetails(response.shipment);
      } else {
        toast.error(
          "Booking doesn't exist or belongs to a different customer.",
        );
        setTrackingDetails(null);
      }
    } catch (error: any) {
      console.error("Error tracking shipment:", error);
      if (error.response?.status === 404) {
        toast.error(
          "Booking doesn't exist or belongs to a different customer.",
        );
      } else {
        toast.error("Failed to track shipment. Please try again.");
      }
      setTrackingDetails(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleTrackShipment();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Track Shipment</h1>
        <p className="mt-1 text-sm text-gray-600">
          Enter your booking ID to track your shipment status
        </p>
      </div>

      {/* Track Shipment Input */}
      <Card>
        <div className="max-w-md mx-auto">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="bookingId"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Enter Booking ID
              </label>
              <div className="flex space-x-3">
                <input
                  id="bookingId"
                  type="text"
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="e.g., 12345"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                />
                <Button
                  onClick={handleTrackShipment}
                  disabled={loading || !bookingId.trim()}
                  className="inline-flex items-center space-x-2"
                >
                  {loading ? (
                    <Spinner size="sm" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  <span>Track</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Tracking Details */}
      {trackingDetails && (
        <Card title="Tracking Details">
          <div className="space-y-6">
            {/* Booking Information */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h3 className="text-lg font-medium text-gray-900 mb-3">
                Booking Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Booking ID
                  </label>
                  <p className="mt-1 text-sm text-gray-900 font-semibold">
                    #{trackingDetails.Booking_ID}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Customer Name
                  </label>
                  <p className="mt-1 text-sm text-gray-900">
                    {trackingDetails.Customer_Name}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Product Name
                  </label>
                  <p className="mt-1 text-sm text-gray-900">
                    {trackingDetails.Product_Name}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Current Status
                  </label>
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      trackingDetails.Current_Status === "Delivered"
                        ? "bg-green-100 text-green-800"
                        : trackingDetails.Current_Status === "In Transit"
                          ? "bg-blue-100 text-blue-800"
                          : trackingDetails.Current_Status === "Docked"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {trackingDetails.Current_Status}
                  </span>
                </div>
              </div>
            </div>

            {/* Route Information */}
            <div className="bg-green-50 rounded-lg p-4">
              <h3 className="text-lg font-medium text-gray-900 mb-3">
                Route Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Origin Port
                  </label>
                  <div className="flex items-center mt-1">
                    <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                    <p className="text-sm text-gray-900">
                      {trackingDetails.Origin_Port}
                    </p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Destination Port
                  </label>
                  <div className="flex items-center mt-1">
                    <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                    <p className="text-sm text-gray-900">
                      {trackingDetails.Dest_Port}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Map */}
            <DeliveryMap
              originPort={trackingDetails.Origin_Port}
              destinationPort={trackingDetails.Dest_Port}
              shipName={trackingDetails.Ship_Name}
              containerNo={trackingDetails.Container_No}
              status={trackingDetails.Current_Status}
            />

            {/* Shipping Details */}
            {(trackingDetails.Ship_Name ||
              trackingDetails.Container_No ||
              trackingDetails.Departure_Date ||
              trackingDetails.Estimated_Arrival) && (
              <div className="bg-yellow-50 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">
                  Shipping Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {trackingDetails.Ship_Name && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Ship Name
                      </label>
                      <div className="flex items-center mt-1">
                        <Ship className="h-4 w-4 text-blue-500 mr-2" />
                        <p className="text-sm text-gray-900">
                          {trackingDetails.Ship_Name}
                        </p>
                      </div>
                    </div>
                  )}
                  {trackingDetails.Container_No && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Container No
                      </label>
                      <div className="flex items-center mt-1">
                        <Container className="h-4 w-4 text-gray-400 mr-2" />
                        <p className="text-sm text-gray-900">
                          {trackingDetails.Container_No}
                        </p>
                      </div>
                    </div>
                  )}
                  {trackingDetails.Departure_Date && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Departure Date
                      </label>
                      <div className="flex items-center mt-1">
                        <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                        <p className="text-sm text-gray-900">
                          {new Date(
                            trackingDetails.Departure_Date,
                          ).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                  )}
                  {trackingDetails.Estimated_Arrival && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Estimated Arrival Date
                      </label>
                      <div className="flex items-center mt-1">
                        <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                        <p className="text-sm text-gray-900">
                          {new Date(
                            trackingDetails.Estimated_Arrival,
                          ).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* No Results State */}
      {!loading && !trackingDetails && bookingId && (
        <div className="text-center py-12">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <p className="text-gray-500 mt-4">No tracking information found</p>
          <p className="text-sm text-gray-400 mt-2">
            Please check your booking ID and try again
          </p>
        </div>
      )}

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: "#363636",
            color: "#fff",
          },
          success: {
            style: {
              background: "#10b981",
            },
          },
          error: {
            style: {
              background: "#ef4444",
            },
          },
        }}
      />
    </div>
  );
};

export default Tracking;
