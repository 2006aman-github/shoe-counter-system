export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <div className="w-12 h-12 rounded-full border-4 border-maroon-100 border-t-maroon-500 animate-spin" />
      <p className="text-lg text-ink/60">{label}</p>
    </div>
  );
}
