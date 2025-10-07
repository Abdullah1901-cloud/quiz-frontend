// composables/useStrictPenalty.js
import { onBeforeUnmount, ref, watch } from 'vue';
import axios from 'axios';
import { useToast } from 'primevue/usetoast';

/**
 * useStrictPenalty
 * - Pasang event listener HANYA saat enabled==true & attemptUuidRef.value ada.
 * - Kirim laporan saat user kembali ke tab (end of away).
 * - `debug` untuk console.log agar gampang tracing.
 *
 * Usage:
 * const { isActive } = useStrictPenalty({
 *   attemptUuidRef: attemptUuid,
 *   enabledRef: computed(() => !!quiz.value?.strict),
 *   onPenalty: handlePenaltyResponse,
 *   debug: true
 * });
 */
export function useStrictPenalty({ attemptUuidRef, enabledRef, onPenalty = null, debug = false }) {
  const toast = useToast();

  let awayStart = null;
  let offlineDuringAway = false;
  const isActive = ref(false);

  const log = (...args) => { if (debug) console.log('[StrictPenalty]', ...args); };
  const nowMs = () => Date.now();

  async function sendViolation(awayStartMs, awayEndMs, offlineFlag) {
    const uuid = attemptUuidRef?.value;
    if (!uuid) {
      log('sendViolation skipped: no attemptUuid');
      return;
    }
    try {
      log('POST /quiz-attempts/report-violation', { uuid, awayStartMs, awayEndMs, offlineFlag });
      const resp = await axios.post(`/quiz-attempts/report-violation/${uuid}`, {
        awayStart: awayStartMs,
        awayEnd: awayEndMs,
        offline: !!offlineFlag
      }, { withCredentials: true });

      const data = resp.data;
      log('server response:', data);

      if (data.action === 'warning') {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: data.message, life: 5000 });
      } else if (data.action === 'penalty') {
        toast.add({ severity: 'warn', summary: 'Penalty', detail: data.message, life: 6000 });
        if (typeof onPenalty === 'function') onPenalty(data);
      } else if (data.action === 'auto_submit') {
        toast.add({ severity: 'info', summary: 'Dikirim otomatis', detail: data.message, life: 6000 });
        if (typeof onPenalty === 'function') onPenalty(data);
      } else if (data.action === 'ignored') {
        log('strict disabled on server, ignoring');
      }
    } catch (err) {
      console.error('[StrictPenalty] sendViolation error', err);
    }
  }

  function handleAwayStart() {
    if (!isActive.value) return;
    if (awayStart) return;
    awayStart = nowMs();
    offlineDuringAway = !navigator.onLine;
    log('away START', { at: awayStart, offlineDuringAway });
  }

  function handleAwayEndAndReport() {
    if (!isActive.value) return;
    if (!awayStart) return;
    const end = nowMs();
    const s = awayStart;
    const offlineFlag = offlineDuringAway;
    awayStart = null;
    offlineDuringAway = false;
    log('away END', { at: end, durationSec: Math.floor((end - s) / 1000), offlineFlag });
    // kirim report saat kembali ke tab / fokus lagi
    sendViolation(s, end, offlineFlag);
  }

  // Handlers
  const visibilityHandler = () => {
    log('visibilitychange', { hidden: document.hidden });
    if (document.hidden) handleAwayStart();
    else handleAwayEndAndReport();
  };
  const blurHandler = () => { log('window blur'); handleAwayStart(); };
  const focusHandler = () => { log('window focus'); handleAwayEndAndReport(); };
  const onlineHandler = () => {
    log('window online', { hidden: document.hidden, awayStart });
    // Jika kembali online tapi tab masih hidden -> laporkan (user online bukan di tab kuis)
    if (awayStart && document.hidden) {
      const end = nowMs();
      sendViolation(awayStart, end, true);
      awayStart = null;
      offlineDuringAway = false;
    }
  };
  const offlineHandler = () => {
    log('window offline');
    offlineDuringAway = true;
  };

  function addListeners() {
    if (isActive.value) return;
    isActive.value = true;
    document.addEventListener('visibilitychange', visibilityHandler);
    window.addEventListener('blur', blurHandler);
    window.addEventListener('focus', focusHandler);
    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);
    log('listeners ATTACHED');
  }

  function removeListeners() {
    if (!isActive.value) return;
    isActive.value = false;
    document.removeEventListener('visibilitychange', visibilityHandler);
    window.removeEventListener('blur', blurHandler);
    window.removeEventListener('focus', focusHandler);
    window.removeEventListener('online', onlineHandler);
    window.removeEventListener('offline', offlineHandler);
    awayStart = null;
    offlineDuringAway = false;
    log('listeners REMOVED');
  }

  // Hidup-mati otomatis berdasarkan strict & uuid
  watch(
    [enabledRef, attemptUuidRef],
    ([enabled, uuid]) => {
      log('watch(enabled, uuid)', { enabled, uuid });
      if (enabled && uuid) addListeners();
      else removeListeners();
    },
    { immediate: true }
  );

  onBeforeUnmount(removeListeners);

  return {
    isActive,
    manualReport: sendViolation, // untuk tes manual
    start: addListeners,
    stop: removeListeners
  };
}
