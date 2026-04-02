import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { Check, Calendar, MapPin, Clock, User } from "lucide-react";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export default async function ConfirmPage(props: { params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) {
  const searchParams = await props.searchParams;
  const id = searchParams?.id as string | undefined;
  if (!id) notFound();

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      store: true,
      staff: { select: { name: true } },
      customer: { select: { name: true, email: true } },
      services: {
        include: {
          service: true,
          addons: { include: { addon: true } },
        },
      },
    },
  });

  if (!appointment) notFound();

  const local = toZonedTime(appointment.startTime, appointment.store.timezone);
  const formattedDate = format(local, "EEEE, MMMM d, yyyy");
  const formattedTime = format(local, "h:mm a");

  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
        <Check className="w-8 h-8 text-emerald-600" />
      </div>
      <h1 className="text-2xl font-bold text-neutral-900 mb-2">You're all set!</h1>
      <p className="text-neutral-500 mb-8">
        Confirmation sent to <span className="font-medium text-neutral-700">{appointment.customer.email}</span>
      </p>

      <div className="bg-white rounded-2xl border border-neutral-200 p-5 text-left space-y-4 mb-8">
        <div className="flex items-center gap-3 text-sm">
          <div className="w-8 h-8 rounded-lg bg-neutral-50 flex items-center justify-center flex-shrink-0">
            <Calendar className="w-4 h-4 text-neutral-500" />
          </div>
          <div>
            <p className="text-neutral-500 text-xs">Date & Time</p>
            <p className="font-medium text-neutral-900">{formattedDate} at {formattedTime}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <div className="w-8 h-8 rounded-lg bg-neutral-50 flex items-center justify-center flex-shrink-0">
            <MapPin className="w-4 h-4 text-neutral-500" />
          </div>
          <div>
            <p className="text-neutral-500 text-xs">Location</p>
            <p className="font-medium text-neutral-900">{appointment.store.name}</p>
            <p className="text-neutral-500 text-xs">{appointment.store.address}, {appointment.store.city}</p>
          </div>
        </div>

        {appointment.staff && (
          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 rounded-lg bg-neutral-50 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-neutral-500" />
            </div>
            <div>
              <p className="text-neutral-500 text-xs">Technician</p>
              <p className="font-medium text-neutral-900">{appointment.staff.name}</p>
            </div>
          </div>
        )}

        <div className="flex items-start gap-3 text-sm">
          <div className="w-8 h-8 rounded-lg bg-neutral-50 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Clock className="w-4 h-4 text-neutral-500" />
          </div>
          <div className="flex-1">
            <p className="text-neutral-500 text-xs mb-1">Services</p>
            {appointment.services.map((s) => (
              <div key={s.id}>
                <div className="flex justify-between">
                  <span className="font-medium text-neutral-900">{s.service.name}</span>
                  <span className="text-neutral-600">{formatCurrency(s.priceSnapshot)}</span>
                </div>
                {s.addons.map((a) => (
                  <div key={a.id} className="flex justify-between text-xs text-neutral-500 ml-3">
                    <span>+ {a.addon.name}</span>
                    <span>+{formatCurrency(a.priceSnapshot)}</span>
                  </div>
                ))}
              </div>
            ))}
            <div className="flex justify-between mt-2 pt-2 border-t border-neutral-100 font-semibold">
              <span>Total</span>
              <span className="text-rose-600">{formatCurrency(appointment.totalPrice)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-rose-50 rounded-xl p-4 text-sm text-rose-700 mb-8">
        <p>📱 You'll receive a reminder 24 hours before your appointment.</p>
        <p className="mt-1">Need to change something? Call us at <a href={`tel:${appointment.store.phone}`} className="font-medium underline">{appointment.store.phone}</a></p>
      </div>

      <div className="flex flex-col gap-3">
        <Link
          href={`/${appointment.store.slug}`}
          className="bg-rose-500 text-white px-6 py-3 rounded-xl font-medium hover:bg-rose-600 transition-colors text-center"
        >
          Book Another Appointment
        </Link>
        <Link
          href="/"
          className="text-sm text-neutral-500 hover:text-neutral-700"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
