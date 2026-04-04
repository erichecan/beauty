"use client";

import { useRef } from "react";
import QRCode from "react-qr-code";
import { Printer } from "lucide-react";

interface StoreQRPosterProps {
  storeName: string;
  storeSlug: string;
  storeAddress: string;
  baseUrl: string;
}

export function StoreQRPoster({ storeName, storeSlug, storeAddress, baseUrl }: StoreQRPosterProps) {
  const posterRef = useRef<HTMLDivElement>(null);

  function handlePrint() {
    if (!posterRef.current) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${storeName} - Book Online</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              background: white;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            }
            .poster {
              width: 400px;
              padding: 48px 40px;
              text-align: center;
              border: 2px solid #e5e5e5;
              border-radius: 24px;
            }
            .emoji { font-size: 48px; margin-bottom: 16px; }
            .title { font-size: 28px; font-weight: 700; color: #171717; margin-bottom: 4px; }
            .subtitle { font-size: 14px; color: #a3a3a3; margin-bottom: 32px; }
            .qr-wrap { display: inline-block; padding: 20px; background: white; border-radius: 16px; margin-bottom: 24px; }
            .cta { font-size: 18px; font-weight: 600; color: #fb7185; margin-bottom: 6px; }
            .url { font-size: 11px; color: #a3a3a3; }
            @media print { body { background: white; } .poster { border: none; } }
          </style>
        </head>
        <body>
          <div class="poster">
            <div class="emoji">💅</div>
            <div class="title">${storeName}</div>
            <div class="subtitle">${storeAddress}</div>
            <div class="qr-wrap">${posterRef.current.querySelector(".qr-svg-wrap")?.innerHTML ?? ""}</div>
            <div class="cta">Book with us online</div>
            <div class="url">${baseUrl}/${storeSlug}/book</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }

  const bookingUrl = `${baseUrl}/${storeSlug}/book`;

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 flex flex-col items-center">
      <div className="text-3xl mb-3">💅</div>
      <h3 className="font-semibold text-neutral-900 text-base">{storeName}</h3>
      <p className="text-xs text-neutral-400 mb-5">{storeAddress}</p>

      <div ref={posterRef}>
        <div className="qr-svg-wrap bg-white p-4 rounded-xl border border-neutral-100 mb-4">
          <QRCode value={bookingUrl} size={160} level="M" />
        </div>
      </div>

      <p className="text-sm font-medium text-rose-500 mb-1">Scan to Book</p>
      <p className="text-[11px] text-neutral-400 mb-5 break-all text-center max-w-[200px]">{bookingUrl}</p>

      <button
        onClick={handlePrint}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
      >
        <Printer className="w-4 h-4" />
        Print Poster
      </button>
    </div>
  );
}
