/* Barcode decoding, off the main thread.
   The page draws the camera frame and hands the pixels over; this worker does the
   decode and answers with the text. One frame in flight at a time, so a slow decode
   can never queue up behind the next frame, and the preview and the scan line keep
   their own animation while this runs. */
importScripts('scanlib.js');
var Z = self.ZXing;
var reader = null, hints = null, fmts = [];
var prevBuf = null, prevGray = null, prevW = 0, prevH = 0;

/* A luminance source built straight from the RGBA pixels the page sent, so the worker
   never needs a canvas. Written as a real subclass: the bundled ZXing base class is a
   native class, and calling it with .call() throws, which is what kept the first
   version from ever decoding. */
class GraySource extends Z.LuminanceSource {
  constructor(gray, w, h) {
    super(w, h);
    this.gray = gray; this.w = w; this.h = h;
  }
  getRow(y, row) {
    const a = y * this.w;
    const line = this.gray.subarray(a, a + this.w);
    if (row) { row.set(line); return row; }
    return line;
  }
  getMatrix() { return this.gray; }
}

function toGray(rgba, w, h) {
  var out = new Uint8ClampedArray(w * h);
  for (var i = 0, j = 0; i < out.length; i++, j += 4) {
    out[i] = (rgba[j] * 299 + rgba[j + 1] * 587 + rgba[j + 2] * 114) / 1000;
  }
  return out;
}

function init() {
  if (reader) return true;
  if (!Z || !Z.MultiFormatReader || !Z.LuminanceSource) return false;
  fmts = [Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39, Z.BarcodeFormat.CODE_93,
          Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A,
          Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.QR_CODE, Z.BarcodeFormat.DATA_MATRIX,
          Z.BarcodeFormat.ITF, Z.BarcodeFormat.CODABAR].filter(function (x) { return x !== undefined && x !== null; });
  hints = new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, fmts);
  hints.set(Z.DecodeHintType.TRY_HARDER, true);
  if (Z.DecodeHintType.ALSO_INVERTED !== undefined) hints.set(Z.DecodeHintType.ALSO_INVERTED, true);
  reader = new Z.MultiFormatReader();
  reader.setHints(hints);
  return true;
}

self.onmessage = function (ev) {
  var d = ev.data || {};
  if (d.ping) { self.postMessage({ ready: init(), fmts: fmts.length }); return; }
  if (!d.buf) return;
  var t0 = (self.performance && performance.now) ? performance.now() : Date.now();
  var code = '', err = '';
  var cur = new Uint8ClampedArray(d.buf);
  try {
    var src = new GraySource(toGray(cur, d.w, d.h), d.w, d.h);
    var out = null;
    try { out = reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(src)), hints); } catch (e) {}
    /* the full-frame pass also tries the second binarizer, for a code the adaptive
       one misses under a shadow or a bright screen */
    if ((!out || !out.getText) && d.deep) {
      try { out = reader.decode(new Z.BinaryBitmap(new Z.GlobalHistogramBinarizer(src)), hints); } catch (e) {}
    }
    /* one sharp frame is enough: if this one found nothing, try the frame before it */
    if ((!out || !out.getText) && prevBuf && prevW === d.w && prevH === d.h) {
      try { out = reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new GraySource(prevGray, prevW, prevH))), hints); } catch (e) {}
    }
    if (out && out.getText) code = out.getText();
  } catch (e) { err = String((e && e.message) || e); }
  prevGray = toGray(cur, d.w, d.h); prevBuf = cur; prevW = d.w; prevH = d.h;
  var ms = ((self.performance && performance.now) ? performance.now() : Date.now()) - t0;
  self.postMessage({ id: d.id, code: code, ms: Math.round(ms), err: err });
};
self.postMessage({ ready: init(), fmts: fmts.length });
