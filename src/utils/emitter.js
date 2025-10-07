import mitt from 'mitt';

const emitter = mitt();

// Tambahkan event buffer (opsional, untuk menangkap saat refresh)
let unauthorizedQueued = false;
let forbiddenQueued = false;

export function emitUnauthorized() {
  if (emitter.all.size > 0) {
    emitter.emit("unauthorized");
  } else {
    unauthorizedQueued = true;
  }
}
export function emitForbidden() {
  if (emitter.all.size > 0) {
    emitter.emit("forbidden");
  } else {
    forbiddenQueued = true;
  }
}

export function onUnauthorized(callback) {
  emitter.on("unauthorized", callback);
  if (unauthorizedQueued) {
    callback(); // jalankan segera jika sebelumnya sudah emit
    unauthorizedQueued = false;
  }
}
export function onForbidden(callback) {
  emitter.on("forbidden", callback);
  if (forbiddenQueued) {
    callback(); // jalankan segera jika sebelumnya sudah emit
    forbiddenQueued = false;
  }
}

export default emitter;
