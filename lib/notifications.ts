import { Resend } from "resend";
import twilio from "twilio";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

const resend = new Resend(process.env.RESEND_API_KEY);
const twilioClient =
  process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    : null;

export interface AppointmentNotificationData {
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  staffName?: string | null;
  startTime: Date;
  timezone: string;
  services: string[];
  appointmentId: string;
}

export async function sendAppointmentConfirmation(
  data: AppointmentNotificationData
) {
  const localTime = toZonedTime(data.startTime, data.timezone);
  const formattedDate = format(localTime, "EEEE, MMMM d, yyyy");
  const formattedTime = format(localTime, "h:mm a");
  const serviceList = data.services.join(", ");

  const emailPromise = resend.emails.send({
    from: process.env.FROM_EMAIL ?? "noreply@nailsalon.com",
    to: data.customerEmail,
    subject: `Appointment Confirmed – ${formattedDate}`,
    html: `
      <h2>Your appointment is confirmed! 💅</h2>
      <p>Hi ${data.customerName},</p>
      <p>We look forward to seeing you at <strong>${data.storeName}</strong>.</p>
      <table>
        <tr><td><strong>Date</strong></td><td>${formattedDate}</td></tr>
        <tr><td><strong>Time</strong></td><td>${formattedTime}</td></tr>
        <tr><td><strong>Services</strong></td><td>${serviceList}</td></tr>
        ${data.staffName ? `<tr><td><strong>Technician</strong></td><td>${data.staffName}</td></tr>` : ""}
        <tr><td><strong>Address</strong></td><td>${data.storeAddress}</td></tr>
      </table>
      <p>Need to reschedule? Call us at <a href="tel:${data.storePhone}">${data.storePhone}</a></p>
      <p>See you soon! 🌸</p>
    `,
  });

  const smsPromise =
    data.customerPhone && twilioClient
      ? twilioClient.messages.create({
          body: `Hi ${data.customerName}! Your nail appointment at ${data.storeName} is confirmed for ${formattedDate} at ${formattedTime}. See you soon! 💅`,
          from: process.env.TWILIO_FROM_NUMBER!,
          to: data.customerPhone,
        })
      : Promise.resolve();

  await Promise.allSettled([emailPromise, smsPromise]);
}

export async function sendAppointmentReminder(
  data: AppointmentNotificationData
) {
  const localTime = toZonedTime(data.startTime, data.timezone);
  const formattedDate = format(localTime, "EEEE, MMMM d");
  const formattedTime = format(localTime, "h:mm a");

  const smsPromise =
    data.customerPhone && twilioClient
      ? twilioClient.messages.create({
          body: `Reminder: Your appointment at ${data.storeName} is tomorrow, ${formattedDate} at ${formattedTime}. We can't wait to see you! 💅`,
          from: process.env.TWILIO_FROM_NUMBER!,
          to: data.customerPhone,
        })
      : Promise.resolve();

  await Promise.allSettled([smsPromise]);
}
