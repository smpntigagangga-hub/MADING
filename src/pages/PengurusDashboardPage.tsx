import { FilePenLine, ImagePlus, Send } from 'lucide-react';
import { DashboardShell } from '@/src/components/DashboardShell';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { useAuth } from '@/src/hooks/useAuth';
import { ROLE_LABELS } from '@/src/utils/roleHelpers';
import { formatIndonesianDateTime } from '@/src/utils/validation';

export function PengurusDashboardPage() {
  const { profile, user, isTrustedAdmin } = useAuth();

  return (
    <DashboardShell
      title="Dashboard Pengurus Mading"
      subtitle="Ruang kolaborasi redaksi siswa untuk menyiapkan draf tulisan, ilustrasi, dan liputan sekolah."
      accentHex="#F97316"
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs text-slate-500">Halo, Redaksi SMPN 3 Gangga</p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[#0B2545]">
              {profile?.fullName || user?.email}
            </h2>
          </div>
          <StatusIndicator status={profile?.accountStatus ?? (isTrustedAdmin ? 'ACTIVE' : 'PENDING')} />
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Role Aktif</dt>
            <dd className="mt-0.5 font-semibold text-[#C2410C]">
              {profile ? ROLE_LABELS[profile.role] : 'Administrator'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Kelas</dt>
            <dd className="mt-0.5 font-medium text-[#0B2545]">
              {profile?.classOrPosition || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Tanggal Disetujui</dt>
            <dd className="mt-0.5 tabular-nums text-[#0B2545]">
              {formatIndonesianDateTime(profile?.approvedAt)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold text-[#0B2545]">
            Alur Publikasi Siswa (Tahap 2)
          </h2>
          <span className="text-xs text-slate-500">Fondasi Firebase siap</span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F97316]/10 text-[#C2410C]">
              <FilePenLine className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0B2545]">
              01. Tulis Draf Karya
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Menyusun artikel berita sekolah, puisi, cerpen, opini, atau laporan
              ekstrakurikuler secara rapi.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F43F5E]/10 text-[#BE123C]">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0B2545]">
              02. Lampirkan Media
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Integrasi Firebase Storage sudah disiapkan di kode layanan untuk
              mengunggah foto kegiatan dan poster karya.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#10B981]/10 text-[#047857]">
              <Send className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0B2545]">
              03. Kirim untuk Kurasi
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Artikel yang selesai diajukan ke Pembina untuk diperiksa sebelum
              tayang resmi di halaman utama.
            </p>
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
