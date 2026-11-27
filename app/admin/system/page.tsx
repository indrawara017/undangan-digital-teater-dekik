import { SystemSettings } from './_components';

export default function SystemPage() {
  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500 pb-10 max-w-5xl mx-auto w-full">
      <SystemSettings />
    </div>
  );
}
