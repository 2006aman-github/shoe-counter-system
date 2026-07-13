import { useCallback, useState } from 'react';
import { verifyTokenRequest, verifySlipRequest, completeClaimRequest } from '../../api/claim';
import { extractErrorMessage } from '../../api/axiosClient';
import ConfirmModal from '../../components/ConfirmModal';
import QRScanner from '../../components/QRScanner';

const MODE = { CHOOSE: 'CHOOSE', SCAN: 'SCAN', SLIP: 'SLIP', VERIFIED: 'VERIFIED', DONE: 'DONE' };

export default function Scan() {
  const [mode, setMode] = useState(MODE.CHOOSE);
  const [slipCode, setSlipCode] = useState('');
  const [claim, setClaim] = useState(null); // { claimId, bagNumber, token?, slipCode? }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const reset = () => {
    setMode(MODE.CHOOSE);
    setSlipCode('');
    setClaim(null);
    setError('');
    setConfirming(false);
  };

  const handleDetected = useCallback(async (token) => {
    setBusy(true);
    setError('');
    try {
      const { data } = await verifyTokenRequest(token);
      setClaim({ claimId: data.data.claimId, bagNumber: data.data.bagNumber, token });
      setMode(MODE.VERIFIED);
    } catch (err) {
      setError(extractErrorMessage(err));
      setMode(MODE.SCAN); // stay on scan, allow retry / fallback to slip
    } finally {
      setBusy(false);
    }
  }, []);

  const submitSlip = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await verifySlipRequest(slipCode.trim());
      setClaim({ claimId: data.data.claimId, bagNumber: data.data.bagNumber, slipCode: slipCode.trim() });
      setMode(MODE.VERIFIED);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const completeClaim = async () => {
    setBusy(true);
    try {
      await completeClaimRequest({ token: claim.token, slipCode: claim.slipCode });
      setMode(MODE.DONE);
    } catch (err) {
      setError(extractErrorMessage(err));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  if (mode === MODE.CHOOSE) {
    return (
      <div className="pt-4 space-y-6">
        <h1 className="text-3xl font-bold">Scan / Claim</h1>
        <div className="space-y-3">
          <button className="btn-primary" onClick={() => setMode(MODE.SCAN)}>Scan QR Code</button>
          <button className="btn-secondary" onClick={() => setMode(MODE.SLIP)}>Enter Paper Slip Code</button>
        </div>
      </div>
    );
  }

  if (mode === MODE.SCAN) {
    return (
      <div className="pt-4 space-y-6">
        <h1 className="text-3xl font-bold">Scan QR Code</h1>
        <QRScanner active onDetected={handleDetected} />
        {busy && <p className="text-center text-ink/60">Checking...</p>}
        {error && (
          <div className="bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl px-4 py-3 text-lg">
            {error}
          </div>
        )}
        <button className="btn-secondary" onClick={reset}>Back</button>
      </div>
    );
  }

  if (mode === MODE.SLIP) {
    return (
      <div className="pt-4 space-y-6">
        <h1 className="text-3xl font-bold">Enter Slip Code</h1>
        <div className="card space-y-4">
          <input
            className="input-field text-center text-3xl font-mono tracking-widest uppercase"
            autoFocus
            value={slipCode}
            onChange={(e) => setSlipCode(e.target.value)}
            placeholder="XXXX-XXXX-XXXX"
          />
        </div>
        {error && (
          <div className="bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl px-4 py-3 text-lg">
            {error}
          </div>
        )}
        <button className="btn-primary" disabled={!slipCode.trim() || busy} onClick={submitSlip}>
          {busy ? 'Checking...' : 'Check Slip'}
        </button>
        <button className="btn-secondary" onClick={reset}>Back</button>
      </div>
    );
  }

  if (mode === MODE.VERIFIED) {
    return (
      <>
        <div className="pt-4 space-y-6">
          <div className="card text-center space-y-4">
            <p className="label-lg">Bag Number</p>
            <p className="text-6xl font-bold text-maroon-500">{claim.bagNumber}</p>
            <p className="text-ink/60">Please retrieve the footwear, then confirm.</p>
          </div>
          <button className="btn-primary" onClick={() => setConfirming(true)}>Claim Complete</button>
          <button className="btn-secondary" onClick={reset}>Cancel</button>
        </div>
        <ConfirmModal
          open={confirming}
          title="Confirm Claim"
          message={`Mark bag ${claim.bagNumber} as claimed and returned to the visitor?`}
          confirmLabel={busy ? 'Saving...' : 'Yes, Claim Complete'}
          onConfirm={completeClaim}
          onCancel={() => setConfirming(false)}
        />
      </>
    );
  }

  if (mode === MODE.DONE) {
    return (
      <div className="pt-4 space-y-6">
        <div className="card text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-leaf-500 text-white text-3xl mx-auto flex items-center justify-center">
            ✓
          </div>
          <h1 className="text-2xl font-bold">Bag {claim.bagNumber} returned</h1>
        </div>
        <button className="btn-primary" onClick={reset}>Scan Next</button>
      </div>
    );
  }

  return null;
}
