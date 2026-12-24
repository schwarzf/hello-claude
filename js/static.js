/**
 * STATIC – die verrauschte Fassung von LATENT (Szenen: js/latent-engine.js).
 * Musik: StaticMusik – Rauschen von der ersten Sekunde, ohne Stille vor dem Ende.
 * Verborgene Form: eine kantige Maske; Farben Phosphorgrün, Magenta, Weißblau;
 * Bildröhren-Zeilen; letztes Wort „SIGNAL LOST“.
 */
LatentEngine.run({ name: "static", music: window.StaticMusik, form: 2, colors: ["#40ff80", "#ff40c0", "#a0c0ff"], tempo: 1.2, title: "STATIC", ending: "SIGNAL LOST", scan: 1 });
