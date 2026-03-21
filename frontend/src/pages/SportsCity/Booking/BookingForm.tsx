import React, { useState } from "react";
import api from "../../../services/api";

interface BookingFormProps {
  onBookingSuccess: () => void;
}

const BookingForm: React.FC<BookingFormProps> = ({ onBookingSuccess }) => {
  const [studentName, setStudentName] = useState("");
  const [sportId, setSportId] = useState(0);
  const [date, setDate] = useState("");

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/bookings", { studentName, sportId, date });
    onBookingSuccess();
    setStudentName("");
    setSportId(0);
    setDate("");
  };

  return (
    <form className="sports-booking-form" onSubmit={handleBooking}>
      <h2 className="sports-booking-form-title">Book Court / Sport</h2>
      <input
        className="sports-booking-input"
        type="text"
        placeholder="Student Name"
        value={studentName}
        onChange={(e) => setStudentName(e.target.value)}
        required
      />
      <input
        className="sports-booking-input"
        type="number"
        placeholder="Sport ID"
        value={sportId}
        onChange={(e) => setSportId(Number(e.target.value))}
        required
      />
      <input
        className="sports-booking-input sports-booking-input-date"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
      />
      <button
        className="sports-booking-submit"
        type="submit"
      >
        Book
      </button>
    </form>
  );
};

export default BookingForm;
