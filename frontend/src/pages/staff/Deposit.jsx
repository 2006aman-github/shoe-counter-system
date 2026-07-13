import { useState } from 'react';
import { createDepositRequest } from '../../api/deposit';
import { extractErrorMessage } from '../../api/axiosClient';
import ConfirmModal from '../../components/ConfirmModal';
import { CLAIM_METHOD } from '../../constants';

const STEPS = { BAG: 'BAG', METHOD: 'METHOD', CONFIRM: 'CONFIRM', RESULT: 'RESULT' };

const METHOD_LABELS = {
  [CLAIM_METHOD.DIGITAL]: { title: 'Digital QR', desc: 'Visitor scans a QR code to claim later' },
  [CLAIM_METHOD.PAPER]: { title: 'Paper Slip', desc: 'Staff writes a code on a physical slip' },
  [CLAIM_METHOD.BOTH]: { title: 'Both', desc: 'Give the visitor a QR code and a paper slip' },
};

export default function Deposit() {
  const [step, setStep] = useState(STEPS.BAG);
  const [bagNumber, setBagNumber] = useState('');
  const [method, setMethod] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setStep(STEPS.BAG);
    setBagNumber('');
    setMethod(null);
    setResult(null);
    setError('');
  };

  const submit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const { data } = await createDepositRequest(bagNumber.trim(), method);
      setResult(data.data);
      setStep(STEPS.RESULT);
    } catch (err) {
      setError(extractErrorMessage(err));
      setStep(STEPS.METHOD);
    } finally {
      setSubmitting(false);
    }
  };

  if (step === STEPS.BAG) {
    return (
      <div className="pt-4 space-y-6">
        <h1 className="text-3xl font-bold">Deposit Footwear</h1>
        <div className="card space-y-4">
          <label className="label-lg block" htmlFor="bagNumber">Bag Number</label>
          <input
            id="bagNumber"
            className="input-field text-center text-4xl tracking-wide"
            autoFocus
            inputMode="numeric"
            value={bagNumber}
            onChange={(e) => setBagNumber(e.target.value)}
            placeholder="e.g. 45"
          />
        </div>
        <button
          className="btn-primary"
          disabled={!bagNumber.trim()}
          onClick={() => setStep(STEPS.METHOD)}
        >
          Next
        </button>
      </div>
    );
  }

  if (step === STEPS.METHOD) {
    return (
      <div className="pt-4 space-y-6">
        <h1 className="text-3xl font-bold">Bag {bagNumber}</h1>
        <p className="label-lg">How will the visitor claim this?</p>

        {error && (
          <div className="bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl px-4 py-3 text-lg">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {Object.entries(METHOD_LABELS).map(([key, { title, desc }]) => (
            <button
              key={key}
              className="w-full text-left card border-2 border-transparent hover:border-maroon-300 active:scale-[0.99] transition"
              onClick={() => {
                setMethod(key);
                setStep(STEPS.CONFIRM);
              }}
            >
              <p className="text-xl font-bold">{title}</p>
              <p className="text-ink/60">{desc}</p>
            </button>
          ))}
        </div>

        <button className="btn-secondary" onClick={() => setStep(STEPS.BAG)}>Back</button>
      </div>
    );
  }

  if (step === STEPS.CONFIRM) {
    return (
      <ConfirmModal
        open
        title="Confirm Deposit"
        message={`Record bag ${bagNumber} as deposited using ${METHOD_LABELS[method].title}?`}
        confirmLabel={submitting ? 'Saving...' : 'Confirm Deposit'}
        onConfirm={submit}
        onCancel={() => setStep(STEPS.METHOD)}
      />
    );
  }

  if (step === STEPS.RESULT) {
    return (
      <div className="pt-4 space-y-6">
        <div className="card text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-leaf-500 text-white text-3xl mx-auto flex items-center justify-center">
            ✓
          </div>
          <h1 className="text-2xl font-bold">Bag {result.bagNumber} deposited</h1>

          {result.qrDataUrl && (
            <div>
              <img src={result.qrDataUrl} alt="QR code for claim" className="mx-auto rounded-2xl border-4 border-maroon-100" />
              <p className="text-ink/60 mt-2">Show this QR to the visitor's phone or print it.</p>
            </div>
          )}

          {result.slipCode && (
            <div className="bg-marigold-400/20 rounded-2xl p-4">
              <p className="label-lg">Write this code on the paper slip:</p>
              <p className="text-4xl font-mono font-bold tracking-widest mt-2">{result.slipCode}</p>
            </div>
          )}
        </div>
        <button className="btn-primary" onClick={reset}>Deposit Another Bag</button>
      </div>
    );
  }

  return null;
}
