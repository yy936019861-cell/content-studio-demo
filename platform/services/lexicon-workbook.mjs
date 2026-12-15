import { lexiconWorkbookRows, MAX_IMPORT_ROWS } from "../domain/lexicon-batch.mjs";

let load;
export function excel() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return load ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL("../vendor/xlsx.full.min.js", import.meta.url).href;
    script.onload = () => window.XLSX ? resolve(window.XLSX) : reject(Error("Excel 组件不可用"));
    script.onerror = () => { script.remove(); load = null; reject(Error("Excel 组件加载失败，请重试")); };
    document.head.append(script);
  });
}

export async function readLexiconWorkbook(file) {
  if (!file?.size || !/\.(xlsx|xls)$/i.test(file.name)) throw Error("请选择一个 .xlsx 或 .xls 文件");
  if (file.size > 5 * 1024 * 1024) throw Error("Excel 文件不能超过 5 MB");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = /\.xlsx$/i.test(file.name) ? [0x50, 0x4b, 3, 4] : [0xd0, 0xcf, 0x11, 0xe0];
  if (!signature.every((value, index) => bytes[index] === value)) throw Error("文件内容与 Excel 格式不符");
  const xlsx = await excel();
  let workbook;
  try { workbook = xlsx.read(bytes, { sheetRows: MAX_IMPORT_ROWS + 2, cellFormula: true }); }
  catch { throw Error("无法读取 Excel 文件，请重新下载模板后填写"); }
  if (workbook.SheetNames.length !== 1) throw Error("请上传只有一张工作表的模板");
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const range = xlsx.utils.decode_range(sheet["!fullref"] || sheet["!ref"] || "A1");
  if (range.e.r > MAX_IMPORT_ROWS || range.e.c >= 100) throw Error("文件超过导入行列限制");
  if (Object.values(sheet).some(cell => cell?.f || cell?.F)) throw Error("导入只接受文本或数值，请先将公式转换为值");
  return xlsx.utils.sheet_to_json(sheet, { range: 0, header: 1, raw: false, defval: "", blankrows: true });
}

export async function downloadLexiconWorkbook(db, catalog, template) {
  const xlsx = await excel();
  const book = xlsx.utils.book_new();
  const rows = lexiconWorkbookRows(db, catalog, template);
  const sheet = xlsx.utils.aoa_to_sheet(rows);
  sheet["!cols"] = rows[0].map((_, index) => ({ wch: index === 1 ? 38 : 20 }));
  xlsx.utils.book_append_sheet(book, sheet, "词库");
  const name = catalog === "mobile" ? "掌上高仙" : "机器人共享";
  xlsx.writeFile(book, name + (template ? "词库模板.xlsx" : "词库.xlsx"));
}
