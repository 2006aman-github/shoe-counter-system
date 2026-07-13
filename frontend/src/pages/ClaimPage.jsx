import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { getPublicClaimRequest } from "../api/publicClaim";

// Friendly, visitor-facing copy only — never surface backend/staff wording
// on this page. Anything not recognized falls back to a generic message.
const ERROR_COPY = {
  INVALID_TOKEN: "This claim link is invalid or has already been used.",
  EXPIRED_DAY: "This claim is from a previous day and is no longer valid.",
  DAY_NOT_OPEN: "This claim is no longer valid. Please check with the counter.",
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Draws the same fixed layout used for both the on-screen QR and the
// saved image/PDF: temple name, "Footwear Claim", QR, bag number, claim ID,
// date, "Valid Today Only". Kept in one place so all three stay in sync.
async function buildClaimCanvas({ templeName, bagNumber, claimId, dateStr, qrDataUrl }) {
  const width = 900;
  const height = 1300;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#FBF7EF";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#7A1E1E";
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.textAlign = "center";

  ctx.fillStyle = "#1A1410";
  ctx.font = "700 46px sans-serif";
  wrapText(ctx, templeName, width / 2, 130, width - 160, 52);

  ctx.fillStyle = "#7A1E1E";
  ctx.font = "600 32px sans-serif";
  ctx.fillText("Footwear Claim", width / 2, 190);

  const qrImg = await loadImage(qrDataUrl);
  const qrSize = 560;
  ctx.drawImage(qrImg, (width - qrSize) / 2, 230, qrSize, qrSize);

  let y = 230 + qrSize + 75;
  ctx.fillStyle = "#1A1410";
  ctx.font = "700 56px sans-serif";
  ctx.fillText(`Bag ${bagNumber}`, width / 2, y);

  y += 55;
  ctx.font = "400 26px monospace";
  ctx.fillText(`Claim ID: ${claimId}`, width / 2, y);

  y += 45;
  ctx.font = "400 28px sans-serif";
  ctx.fillText(dateStr, width / 2, y);

  y += 60;
  ctx.fillStyle = "#B87613";
  ctx.font = "700 32px sans-serif";
  ctx.fillText("VALID TODAY ONLY", width / 2, y);

  return canvas;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let lines = [];
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, startY + i * lineHeight));
}

export default function ClaimPage() {
  const { token } = useParams();
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [errorMessage, setErrorMessage] = useState("");
  const [claim, setClaim] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState(null);
  const [showChoices, setShowChoices] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await getPublicClaimRequest(token);
        if (cancelled) return;
        setClaim(data.data);

        const claimUrl = `${window.location.origin}/c/${token}`;
        const dataUrl = await QRCode.toDataURL(claimUrl, {
          errorCorrectionLevel: "M",
          margin: 2,
          width: 480,
        });
        if (cancelled) return;
        setQrDataUrl(dataUrl);
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        const code = err?.response?.data?.code;
        setErrorMessage(ERROR_COPY[code] || "This claim could not be loaded. Please check with the counter.");
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const dateStr = claim ? new Date(claim.date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "";

  const saveAsImage = useCallback(async () => {
    setSaving(true);
    try {
      const canvas = await buildClaimCanvas({
        templeName: claim.templeName,
        bagNumber: claim.bagNumber,
        claimId: claim.claimId,
        dateStr,
        qrDataUrl,
      });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `footwear-claim-bag-${claim.bagNumber}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSaved(true);
      setShowChoices(false);
    } finally {
      setSaving(false);
    }
  }, [claim, dateStr, qrDataUrl]);

  const downloadAsPdf = useCallback(async () => {
    setSaving(true);
    try {
      const canvas = await buildClaimCanvas({
        templeName: claim.templeName,
        bagNumber: claim.bagNumber,
        claimId: claim.claimId,
        dateStr,
        qrDataUrl,
      });
      const imgData = canvas.toDataURL("image/png");

      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const imgWidth = pageWidth * 0.8;
      const imgHeight = (canvas.height / canvas.width) * imgWidth;
      const x = (pageWidth - imgWidth) / 2;
      const y = (pageHeight - imgHeight) / 2;
      doc.addImage(imgData, "PNG", x, y, imgWidth, imgHeight);
      doc.save(`footwear-claim-bag-${claim.bagNumber}.pdf`);

      setSaved(true);
      setShowChoices(false);
    } finally {
      setSaving(false);
    }
  }, [claim, dateStr, qrDataUrl]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-6">
        <div className="w-12 h-12 rounded-full border-4 border-maroon-100 border-t-maroon-500 animate-spin" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-6">
        <div className="card max-w-sm text-center space-y-3">
          <p className="text-3xl">⚠️</p>
          <p className="text-xl font-semibold">{errorMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sand flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-sm text-center space-y-1">
        <h1 className="text-2xl font-bold leading-tight">{claim.templeName}</h1>
        <p className="text-lg font-semibold text-maroon-600">Footwear Claim</p>
      </div>

      <div className="w-full max-w-sm mt-6 card text-center space-y-5">
        {qrDataUrl && (
          <img src={qrDataUrl} alt="Your claim QR code" className="mx-auto rounded-2xl border-4 border-maroon-100 w-full max-w-[280px]" />
        )}

        <p className="text-5xl font-bold">Bag {claim.bagNumber}</p>

        <div className="text-ink/60 space-y-1">
          <p className="font-mono text-sm break-all">Claim ID: {claim.claimId}</p>
          <p>{dateStr}</p>
        </div>

        <p className="inline-block bg-marigold-400/20 text-marigold-600 font-bold text-lg rounded-full px-4 py-2">VALID TODAY ONLY</p>
      </div>

      <div className="w-full max-w-sm mt-6 space-y-3">
        {!showChoices && !saved && (
          <button className="btn-primary" onClick={() => setShowChoices(true)}>
            Save Claim
          </button>
        )}

        {showChoices && !saved && (
          <>
            <button className="btn-primary" disabled={saving} onClick={saveAsImage}>
              {saving ? "Saving..." : "Save as Image"}
            </button>
            <button className="btn-secondary" disabled={saving} onClick={downloadAsPdf}>
              {saving ? "Saving..." : "Download PDF"}
            </button>
          </>
        )}

        {saved && (
          <div className="card bg-leaf-500/10 border-2 border-leaf-500 text-center space-y-2">
            <p className="text-2xl">✅</p>
            <p className="text-lg font-semibold">Claim saved successfully.</p>
            <p className="text-ink/70">Please verify that it appears in your Gallery (Image) or Downloads (PDF) before leaving the counter.</p>
            <button
              className="btn-secondary mt-2"
              onClick={() => {
                setSaved(false);
                setShowChoices(true);
              }}
            >
              Save Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
