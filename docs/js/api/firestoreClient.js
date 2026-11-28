import { db } from "./firebase-config.js";
import { doc, getDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const CACHE_VERSION = "kt_v1_";

export async function obtenerCatalogo(nombreArchivo) {
  const clave = nombreArchivo.replace(/\.json$/i, "");
  const cacheKey = `${CACHE_VERSION}${clave}`;

  const enCache = localStorage.getItem(cacheKey);
  if (enCache) {
    return JSON.parse(enCache);
  }

  const docRef = doc(db, "catalogos", clave);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error(`El catálogo '${clave}' no existe en Firestore.`);
  }

  const meta = docSnap.data();
  let resultado;

  if (meta.serialized) {
    resultado = JSON.parse(meta.payload);
  } else if (meta.isChunked) {
    const partesSnap = await getDocs(collection(db, "catalogos", clave, "partes"));
    if (meta.isArray) {
      resultado = [];
      partesSnap.forEach((p) => {
        resultado.push(...p.data().items);
      });
    } else {
      resultado = {};
      partesSnap.forEach((p) => {
        Object.assign(resultado, p.data());
      });
    }
  } else if (meta.isArray) {
    resultado = meta.items;
  } else {
    resultado = meta;
  }

  try {
    localStorage.setItem(cacheKey, JSON.stringify(resultado));
  } catch (e) {
    console.warn("No se pudo guardar en localStorage:", e);
  }

  return resultado;
}