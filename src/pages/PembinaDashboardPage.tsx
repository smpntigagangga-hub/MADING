import { BookOpenCheck, CheckSquare, FolderKanban, MessageSquareText } from 'lucide-react';
import { DashboardShell } from '@/src/components/DashboardShell';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { useAuth } from '@/src/hooks/useAuth';
import { ROLE_LABELS } from '@/src/utils/roleHelpers';
import { formatIndonesianDateTime } from '@/src/utils/validation';

export function PembinaDashboardPage() {
  const { profile, user, isTrustedAdmin } = useAuth();

  return (
    <DashboardShell
      title="Dashboard Pembina Mading"
      subtitle="Pusat supervisi redaksi, kurasi karya siswa, dan pendampingan publikasi sekolah."
      accentHex="#7C3AED"
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs text-slate-500">Selamat datang kembali</p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[#0B2545]">
              {profile?.fullName || user?.email}
            </h2>
          </div>
          <StatusIndicator status={profile?.accountStatus ?? (isTrustedAdmin ? 'ACTIVE' : 'PENDING')} />
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Role Aktif</dt>
            <dd className="mt-0.5 font-semibold text-[#7C3AED]">
              {profile ? ROLE_LABELS[profile.role] : 'Administrator'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Jabatan</dt>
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
            Modul Kerja Tahap Berikutnya
          </h2>
          <span className="text-xs text-slate-500">Disiapkan untuk Tahap 2</span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#7C3AED]/10 text-[#7C3AED]">
              <CheckSquare className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0B2545]">
              Antrean Review Naskah
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Meninjau draf artikel yang diajukan pengurus mading sebelum
              diterbitkan ke beranda sekolah.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0EA5E9]/10 text-[#0369A1]">
              <FolderKanban className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0B2545]">
              Kurasi Kategori &amp; Edisi
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Menyusun rubrik unggulan, jadwal terbit bulanan, dan tema khusus
              kegiatan sekolah.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#10B981]/10 text-[#047857]">
              <MessageSquareText className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0B2545]">
              Catatan Pembinaan
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Memberikan masukan editorial terstruktur untuk meningkatkan kualitas
              literasi dan karya visual siswa.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-slate-200 bg-[#F0F7FF] p-5 flex items-start gap-3 text-sm text-[#0B2545]">
        <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
        <p className="leading-relaxed">
          Fondasi autentikasi, profil Firestore, dan pembatasan akses role Pembina
          telah aktif. Fitur penulisan dan persetujuan artikel nyata akan dibuka
          pada Tahap 2 setelah seluruh fondasi Tahap 1 diverifikasi bersama.
        </p>
      </section>
    </DashboardShell>
  );
}
