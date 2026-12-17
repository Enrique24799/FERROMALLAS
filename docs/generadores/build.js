const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow,
  TableCell, WidthType, ShadingType, BorderStyle, PageBreak, TableOfContents,
  LevelFormat, VerticalAlign, Header, Footer, PageNumber
} = require('docx');

const NAVY = '1A2B4A', GOLD = '8A6A30', GREY = '5A5F72', HDRBG = '1A2B4A';
const ZEBRA = 'F7F6F3', NOTEBG = 'F6EFE2', BORD = 'D8D5CC';
const W = 9600;

const NB = { style: BorderStyle.SINGLE, size: 4, color: BORD };
const CELLB = { top: NB, bottom: NB, left: NB, right: NB };
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NOB = { top: NONE, bottom: NONE, left: NONE, right: NONE };

function p(text, o = {}) {
  return new Paragraph({
    spacing: { before: o.before ?? 0, after: o.after ?? 110, line: o.line ?? 264 },
    alignment: o.align,
    indent: o.indent,
    children: [new TextRun({ text, size: o.size ?? 21, color: o.color, bold: o.bold, italics: o.italics })]
  });
}

// Rich paragraph: array of [text, {bold,italics,color}]
function rp(parts, o = {}) {
  return new Paragraph({
    spacing: { before: o.before ?? 0, after: o.after ?? 110, line: o.line ?? 264 },
    indent: o.indent,
    children: parts.map(x => new TextRun({
      text: Array.isArray(x) ? x[0] : x,
      size: o.size ?? 21,
      bold: Array.isArray(x) ? x[1] && x[1].b : false,
      italics: Array.isArray(x) ? x[1] && x[1].i : false,
      color: Array.isArray(x) && x[1] && x[1].c ? x[1].c : undefined
    }))
  });
}

function bullet(text, o = {}) {
  return new Paragraph({
    numbering: { reference: 'bul', level: o.level ?? 0 },
    spacing: { after: o.after ?? 70, line: 264 },
    children: [new TextRun({ text, size: 21 })]
  });
}

function bulletRich(parts, o = {}) {
  return new Paragraph({
    numbering: { reference: 'bul', level: o.level ?? 0 },
    spacing: { after: o.after ?? 70, line: 264 },
    children: parts.map(x => new TextRun({
      text: Array.isArray(x) ? x[0] : x,
      size: 21,
      bold: Array.isArray(x) ? x[1] && x[1].b : false,
      italics: Array.isArray(x) ? x[1] && x[1].i : false
    }))
  });
}

function h1(t) { return new Paragraph({ text: t, heading: HeadingLevel.HEADING_1, pageBreakBefore: true }); }
function h1n(t) { return new Paragraph({ text: t, heading: HeadingLevel.HEADING_1 }); }
function h2(t) { return new Paragraph({ text: t, heading: HeadingLevel.HEADING_2 }); }
function h3(t) { return new Paragraph({ text: t, heading: HeadingLevel.HEADING_3 }); }

function cellPara(text, o = {}) {
  const runs = String(text).split('||').map((seg, i) => new TextRun({
    text: seg, size: o.size ?? 18, bold: o.bold, color: o.color,
    italics: o.italics
  }));
  return new Paragraph({
    spacing: { before: 30, after: 30, line: 240 },
    alignment: o.align,
    children: runs
  });
}

// headers: array of strings; rows: array of arrays; widths: array summing to W
function tbl(headers, rows, widths, opts = {}) {
  const headRow = new TableRow({
    tableHeader: true,
    children: headers.map((htxt, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      shading: { type: ShadingType.CLEAR, fill: opts.headBg ?? HDRBG, color: 'auto' },
      margins: { top: 60, bottom: 60, left: 90, right: 90 },
      verticalAlign: VerticalAlign.CENTER,
      borders: CELLB,
      children: [cellPara(htxt, { bold: true, color: 'FFFFFF', size: 18 })]
    }))
  });
  const bodyRows = rows.map((r, ri) => new TableRow({
    cantSplit: true,
    children: r.map((c, ci) => new TableCell({
      width: { size: widths[ci], type: WidthType.DXA },
      shading: (ri % 2 === 1 && !opts.noBorders) ? { type: ShadingType.CLEAR, fill: ZEBRA, color: 'auto' } : undefined,
      margins: { top: 55, bottom: 55, left: 90, right: 90 },
      verticalAlign: VerticalAlign.TOP,
      borders: opts.noBorders ? NOB : CELLB,
      children: String(c).split('\n').map(line =>
        cellPara(line, { bold: ci === 0 && opts.boldFirst !== false, size: 18 }))
    }))
  }));
  return new Table({
    columnWidths: widths,
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    rows: opts.noHead ? bodyRows : [headRow, ...bodyRows]
  });
}

function note(title, lines) {
  return new Table({
    columnWidths: [W],
    width: { size: W, type: WidthType.DXA },
    rows: [new TableRow({
      cantSplit: true,
      children: [new TableCell({
        width: { size: W, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: NOTEBG, color: 'auto' },
        margins: { top: 120, bottom: 120, left: 160, right: 160 },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: 'E0D2B4' },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E0D2B4' },
          left: { style: BorderStyle.SINGLE, size: 18, color: 'C8A165' },
          right: { style: BorderStyle.SINGLE, size: 4, color: 'E0D2B4' }
        },
        children: [
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: title, bold: true, size: 19, color: GOLD, allCaps: true })]
          }),
          ...lines.map(l => new Paragraph({
            spacing: { after: 50, line: 250 },
            children: [new TextRun({ text: l, size: 19 })]
          }))
        ]
      })]
    })]
  });
}

function spacer(h) { return new Paragraph({ spacing: { after: h ?? 120 }, children: [] }); }

module.exports = { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W,
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak,
  TableOfContents, LevelFormat, BorderStyle, Header, Footer, PageNumber, NAVY, GOLD, GREY };
