import React, { useState } from "react";
import api from "../../../services/api";
import "../../../styles/SportsCity/BookingForm.css";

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
    <form className="booking-form" onSubmit={handleBooking}>
      <h2>Book Court / Sport</h2>
      <input
        type="text"
        placeholder="Student Name"
        value={studentName}
        onChange={(e) => setStudentName(e.target.value)}
        required
      />
      <input
        type="number"
        placeholder="Sport ID"
        value={sportId}
        onChange={(e) => setSportId(Number(e.target.value))}
        required
      />
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
      />
      <button type="submit">Book</button>
    </form>
  );
};

export default BookingForm;
