const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const fs = require("fs");
const path = require("path");

const serviceAccount = require("../serviceAccountKey.json");

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();
const DATA_DIR = path.join(__dirname, "../docs/data");
const MAX_BYTES = 750 * 1024; // Límite seguro bajo el máximo de 1 MiB de Firestore

async function subirArchivo(nombreArchivo) {
  const clave = nombreArchivo.replace(/\.json$/i, "");
  const ruta = path.join(DATA_DIR, nombreArchivo);
  const contenidoCrudo = fs.readFileSync(ruta, "utf8");
  const data = JSON.parse(contenidoCrudo);
  const pesoBytes = Buffer.byteLength(contenidoCrudo, "utf8");
  const docPrincipal = db.collection("catalogos").doc(clave);

  if (pesoBytes < MAX_BYTES) {
    try {
      const payload = Array.isArray(data) ? { isArray: true, items: data } : data;
      await docPrincipal.set(payload);
      console.log(`[OK] ${nombreArchivo} subido en 1 documento (${(pesoBytes / 1024).toFixed(1)} KB).`);
    } catch (err) {
      await docPrincipal.set({ serialized: true, payload: contenidoCrudo });
      console.log(`[OK-SERIALIZADO] ${nombreArchivo} subido (${(pesoBytes / 1024).toFixed(1)} KB).`);
    }
    return;
  }

  console.log(`[DIVIDIENDO] ${nombreArchivo} pesa ${(pesoBytes / 1024).toFixed(1)} KB. Particionando...`);
  const esArreglo = Array.isArray(data);
  await docPrincipal.set({ isChunked: true, isArray: esArreglo });

  const entradas = esArreglo ? data : Object.entries(data);
  let lote = {};
  let listaLote = [];
  let pesoActual = 0;
  let indiceParte = 1;

  for (const item of entradas) {
    const pesoItem = Buffer.byteLength(JSON.stringify(item), "utf8");

    if (pesoActual + pesoItem > MAX_BYTES && pesoActual > 0) {
      const refParte = docPrincipal.collection("partes").doc(`parte_${indiceParte}`);
      await refParte.set(esArreglo ? { items: listaLote } : lote);
      console.log(`   -> Subida parte_${indiceParte}`);
      indiceParte++;
      lote = {};
      listaLote = [];
      pesoActual = 0;
    }

    if (esArreglo) {
      listaLote.push(item);
    } else {
      const [k, v] = item;
      lote[k] = v;
    }
    pesoActual += pesoItem;
  }

  if (pesoActual > 0) {
    const refParte = docPrincipal.collection("partes").doc(`parte_${indiceParte}`);
    await refParte.set(esArreglo ? { items: listaLote } : lote);
    console.log(`   -> Subida parte_${indiceParte}`);
  }
}

async function migrarTodo() {
  const archivos = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith(".json"));
  for (const archivo of archivos) {
    await subirArchivo(archivo);
  }
  console.log("Migración completada con éxito.");
  process.exit(0);
}

migrarTodo().catch((err) => {
  console.error("Error durante la migración:", err);
  process.exit(1);
});