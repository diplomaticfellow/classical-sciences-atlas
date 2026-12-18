import fs from "node:fs";
import path from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const publicRoot = path.resolve("public");
const curriculumPath = path.resolve("src/data/stage1-aqidah-v2.json");
const curriculum = JSON.parse(fs.readFileSync(curriculumPath, "utf8"));
const referencedFiles = new Set();

function visit(value) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) visit(item);
    return;
  }

  for (const key of ["viewUrl", "previewUrl"]) {
    const url = value[key];
    if (typeof url !== "string" || !url) continue;

    const pathname = new URL(url, "https://local.invalid").pathname;
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(pathname);
    } catch {
      throw new Error(`Invalid percent-encoding in PDF URL: ${url}`);
    }

    if (!decodedPath.startsWith("/pdfs/")) {
      throw new Error(`PDF URL must point inside /pdfs/: ${url}`);
    }

    const filePath = path.resolve(publicRoot, decodedPath.slice(1));
    if (!filePath.startsWith(publicRoot + path.sep)) {
      throw new Error(`PDF URL escapes the public directory: ${url}`);
    }
    referencedFiles.add(filePath);
  }

  for (const child of Object.values(value)) visit(child);
}

visit(curriculum);

if (referencedFiles.size === 0) {
  throw new Error("No PDF references were found in the curriculum data.");
}

function collectPdfFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectPdfFiles(entryPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".pdf")) {
      files.push(entryPath);
    }
  }
  return files;
}

const allPdfFiles = new Set([...referencedFiles, ...collectPdfFiles(publicRoot)]);

for (const filePath of [...allPdfFiles].sort()) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error(`Referenced PDF does not exist: ${path.relative(publicRoot, filePath)}`);
  }
  const fd = fs.openSync(filePath, "r");
  try {
    const header = Buffer.alloc(5);
    const bytesRead = fs.readSync(fd, header, 0, 5, 0);
    if (bytesRead !== 5 || header.toString("ascii") !== "%PDF-") {
      throw new Error(`Referenced asset is not a PDF: ${path.relative(publicRoot, filePath)}`);
    }
  } finally {
    fs.closeSync(fd);
  }
  const loadingTask = getDocument({
    data: new Uint8Array(fs.readFileSync(filePath)),
    useSystemFonts: true,
    isEvalSupported: false,
    verbosity: 0,
  });
  try {
    const pdf = await loadingTask.promise;
    const samplePages = [...new Set([1, Math.ceil(pdf.numPages / 2), pdf.numPages])];
    for (const pageNumber of samplePages) {
      const page = await pdf.getPage(pageNumber);
      await page.getOperatorList();
    }
    console.log(
      `PASS: ${path.relative(publicRoot, filePath)} — PDF.js parsed ${pdf.numPages} pages (sampled ${samplePages.join(", ")})`,
    );
  } catch (error) {
    throw new Error(
      `PDF.js could not parse ${path.relative(publicRoot, filePath)}: ${String(error)}`,
    );
  } finally {
    await loadingTask.destroy();
  }
}

console.log(
  `Verified ${allPdfFiles.size} PDF file(s), including ${referencedFiles.size} unique curriculum reference(s).`,
);
