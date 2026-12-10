/**
 * export-excel.js
 * Generator berkas Excel (.xlsx) murni di browser tanpa dependensi eksternal.
 * Menghasilkan 2 sheet:
 *   1. Rincian Pembelian (daftar barang, jumlah, harga, nama toko, nama pemilik toko)
 *   2. Rekap per Toko (total pesanan, total barang, dan total uang dikeluarkan per toko)
 */

(function (global) {
  "use strict";

  const encoder = new TextEncoder();

  // CRC32 lookup table
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function u16(v) {
    return [v & 0xff, (v >>> 8) & 0xff];
  }

  function u32(v) {
    return [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
  }

  function buildZip(files) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const f of files) {
      const nameBytes = encoder.encode(f.name);
      const dataBytes = typeof f.content === "string" ? encoder.encode(f.content) : f.content;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local file header (30 bytes + name)
      const localHeader = new Uint8Array([
        0x50, 0x4b, 0x03, 0x04, // signature
        20, 0,                  // version needed
        0, 0,                   // flags
        0, 0,                   // compression: store (0)
        0, 0, 0, 0,             // mod time/date
        ...u32(crc),
        ...u32(size),
        ...u32(size),
        ...u16(nameBytes.length),
        0, 0                    // extra len
      ]);

      localParts.push(localHeader, nameBytes, dataBytes);

      // Central directory header (46 bytes + name)
      const centralHeader = new Uint8Array([
        0x50, 0x4b, 0x01, 0x02,
        20, 0,
        20, 0,
        0, 0,
        0, 0,
        0, 0, 0, 0,
        ...u32(crc),
        ...u32(size),
        ...u32(size),
        ...u16(nameBytes.length),
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ...u32(offset)
      ]);

      centralParts.push(centralHeader, nameBytes);
      offset += localHeader.length + nameBytes.length + size;
    }

    let centralSize = 0;
    for (const c of centralParts) centralSize += c.length;

    const eocd = new Uint8Array([
      0x50, 0x4b, 0x05, 0x06,
      0, 0, 0, 0,
      ...u16(files.length),
      ...u16(files.length),
      ...u32(centralSize),
      ...u32(offset),
      0, 0
    ]);

    const totalLen = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const part of localParts) {
      out.set(part, pos);
      pos += part.length;
    }
    for (const part of centralParts) {
      out.set(part, pos);
      pos += part.length;
    }
    out.set(eocd, pos);
    return new Blob([out], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
  }

  function escXml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function colName(idx) {
    let s = "";
    let n = idx + 1;
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function buildSheetXml(rows, colWidths) {
    const colsXml = colWidths
      .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
      .join("");

    const rowsXml = rows
      .map((row, rIdx) => {
        const rNum = rIdx + 1;
        const cells = row
          .map((cell, cIdx) => {
            const ref = `${colName(cIdx)}${rNum}`;
            const style = cell.s !== undefined ? ` s="${cell.s}"` : "";
            if (cell.v === null || cell.v === undefined || cell.v === "") {
              return `<c r="${ref}"${style}/>`;
            }
            if (typeof cell.v === "number" && !Number.isNaN(cell.v)) {
              return `<c r="${ref}" t="n"${style}><v>${cell.v}</v></c>`;
            }
            return `<c r="${ref}" t="inlineStr"${style}><is><t>${escXml(cell.v)}</t></is></c>`;
          })
          .join("");
        return `<row r="${rNum}">${cells}</row>`;
      })
      .join("");

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
  }

  function downloadOrdersExcel(orders, recap, namaUsaha) {
    // Style indices in styles.xml:
    // 0: normal, 1: title bold, 2: subtitle italic, 3: header (navy bg + white bold), 4: currency Rp, 5: total bold currency, 6: total label bold
    const sheet1Rows = [
      [{ v: `Laporan Pesanan Pembelian - ${namaUsaha}`, s: 1 }],
      [{ v: `Berisi daftar barang dibeli, harga, nama toko langganan, dan pemilik toko`, s: 2 }],
      [],
      [
        { v: "No. Pesanan", s: 3 },
        { v: "Tanggal Pesan", s: 3 },
        { v: "Tanggal Diterima", s: 3 },
        { v: "Nama Toko Langganan", s: 3 },
        { v: "Nama Pemilik Toko", s: 3 },
        { v: "No. WhatsApp", s: 3 },
        { v: "Nama Barang", s: 3 },
        { v: "Jumlah", s: 3 },
        { v: "Satuan", s: 3 },
        { v: "Harga Satuan (Rp)", s: 3 },
        { v: "Total Harga (Rp)", s: 3 }
      ]
    ];

    let grandTotal = 0;
    for (const ord of orders) {
      for (const it of ord.items) {
        const subtotal = it.qty * it.hargaSatuan;
        grandTotal += subtotal;
        sheet1Rows.push([
          { v: ord.id, s: 0 },
          { v: ord.tanggalBuat, s: 0 },
          { v: ord.tanggalTerima || "-", s: 0 },
          { v: ord.namaToko, s: 0 },
          { v: ord.namaPemilik, s: 0 },
          { v: ord.whatsapp, s: 0 },
          { v: it.nama, s: 0 },
          { v: it.qty, s: 0 },
          { v: it.satuan, s: 0 },
          { v: it.hargaSatuan, s: 4 },
          { v: subtotal, s: 4 }
        ]);
      }
    }
    sheet1Rows.push([
      { v: "TOTAL KESELURUHAN", s: 6 },
      { v: "", s: 6 }, { v: "", s: 6 }, { v: "", s: 6 }, { v: "", s: 6 }, { v: "", s: 6 },
      { v: "", s: 6 }, { v: "", s: 6 }, { v: "", s: 6 }, { v: "", s: 6 },
      { v: grandTotal, s: 5 }
    ]);

    const sheet2Rows = [
      [{ v: `Rekap Total Pembelian per Toko - ${namaUsaha}`, s: 1 }],
      [{ v: `Ringkasan total uang yang dikeluarkan untuk masing-masing toko langganan`, s: 2 }],
      [],
      [
        { v: "Nama Toko Langganan", s: 3 },
        { v: "Nama Pemilik Toko", s: 3 },
        { v: "No. WhatsApp", s: 3 },
        { v: "Jumlah Pesanan", s: 3 },
        { v: "Total Unit Barang", s: 3 },
        { v: "Total Uang Dikeluarkan (Rp)", s: 3 }
      ]
    ];

    let recapTotal = 0;
    let recapOrders = 0;
    let recapUnits = 0;
    for (const r of recap) {
      recapTotal += r.totalUang;
      recapOrders += r.jumlahPesanan;
      recapUnits += r.totalUnit;
      sheet2Rows.push([
        { v: r.namaToko, s: 0 },
        { v: r.namaPemilik, s: 0 },
        { v: r.whatsapp, s: 0 },
        { v: r.jumlahPesanan, s: 0 },
        { v: r.totalUnit, s: 0 },
        { v: r.totalUang, s: 4 }
      ]);
    }
    sheet2Rows.push([
      { v: "TOTAL SEMUA TOKO", s: 6 },
      { v: "", s: 6 },
      { v: "", s: 6 },
      { v: recapOrders, s: 6 },
      { v: recapUnits, s: 6 },
      { v: recapTotal, s: 5 }
    ]);

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="11"/><color rgb="FF172B4D"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FF172B4D"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF64748B"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF172B4D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEAF3FF"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><top style="thin"><color rgb="FF4F83CC"/></top><bottom style="double"><color rgb="FF172B4D"/></bottom></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="7">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
  </cellXfs>
</styleSheet>`;

    const files = [
      {
        name: "[Content_Types].xml",
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`
      },
      {
        name: "_rels/.rels",
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
      },
      {
        name: "xl/workbook.xml",
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Rincian Pembelian" sheetId="1" r:id="rId1"/>
    <sheet name="Rekap per Toko" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`
      },
      {
        name: "xl/_rels/workbook.xml.rels",
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
      },
      { name: "xl/styles.xml", content: stylesXml },
      {
        name: "xl/worksheets/sheet1.xml",
        content: buildSheetXml(sheet1Rows, [14, 14, 15, 22, 20, 16, 24, 10, 11, 18, 20])
      },
      {
        name: "xl/worksheets/sheet2.xml",
        content: buildSheetXml(sheet2Rows, [24, 22, 18, 16, 18, 26])
      }
    ];

    const blob = buildZip(files);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Laporan_Pesanan_DemandWise_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  global.DemandWiseExcel = {
    downloadOrdersExcel
  };
})(window);
