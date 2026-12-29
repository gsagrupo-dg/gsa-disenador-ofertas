/* Plantillas GSA. Los datos se completan exclusivamente en el navegador. */
(function () {
  'use strict';
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const P = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const C = 'http://schemas.openxmlformats.org/package/2006/content-types';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  const labels = {
    paletizado: 'Instalación de estanterías de paletización convencional',
    manual: 'Instalación de estanterías de almacenaje de carga manual',
    ligera: 'Instalación de estantería ligera',
    entreplanta: 'Proyecto de entreplanta',
    vario: 'Suministro de material vario'
  };
  const names = { paletizado: 'Rack paletizado', manual: 'Rack manual', ligera: 'Estantería ligera',
    entreplanta: 'Entreplanta', vario: 'Material vario' };
  const headings = {
    paletizado: ['Características técnicas de la instalación', 'Lista de materiales', 'Oferta', 'Documento de conformidad de la oferta', 'Condiciones generales de montaje y suministro'],
    manual: ['Características técnicas de la instalación', 'Lista de materiales', 'Oferta', 'Documento de conformidad de la oferta', 'Condiciones generales de montaje y suministro'],
    ligera: ['Descripción del sistema', 'Materiales presupuestados', 'Oferta', 'Documento de conformidad de la oferta', 'Condiciones generales de montaje y suministro'],
    entreplanta: ['Entreplanta metálica', 'Sistema constructivo y materiales', 'Oferta económica', 'Confirmación de pedido', 'Condiciones generales de montaje'],
    vario: ['Especificaciones técnicas', 'Materiales', 'Oferta', 'Documento de conformidad de la oferta', 'Condiciones de venta y suministro']
  };
  const cache = new Map(), enc = new TextEncoder(), dec = new TextDecoder();
  function resolve(of) {
    const choice = of.documento?.plantilla;
    if (Object.hasOwn(labels, choice)) return choice;
    const types = [...new Set((of.filas || []).map(f => f.tipo))];
    if (types.length !== 1) return 'vario';
    return types[0] === 'manual' ? 'manual' : types[0] === 'selectivo' || types[0] === 'compacto' ? 'paletizado'
      : types[0] === 'ligera' ? 'ligera' : 'vario';
  }
  function values(of, empresa, fecha) {
    const d = of.documento?.plantillaDatos || {}, key = resolve(of);
    return { codigo: of.codigo || '', cliente: of.cliente || '', fecha: fecha(of.fecha),
      titulo: d.titulo || labels[key], empresa: empresa.nombre || 'GSA',
      contacto: d.contacto || '', direccion: d.direccion || '', localidad: d.localidad || '',
      provincia: d.provincia || '', responsable: d.responsable || '' };
  }
  function unzipStored(bytes) {
    const a = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const v = new DataView(a.buffer, a.byteOffset, a.byteLength), files = new Map();
    let p = 0;
    while (p + 30 <= a.length && v.getUint32(p, true) === 0x04034b50) {
      if (v.getUint16(p + 8, true) !== 0) throw new Error('Formato ZIP inesperado');
      const size = v.getUint32(p + 18, true), n = v.getUint16(p + 26, true), x = v.getUint16(p + 28, true);
      const name = dec.decode(a.slice(p + 30, p + 30 + n)), start = p + 30 + n + x;
      files.set(name, a.slice(start, start + size)); p = start + size;
    }
    return files;
  }
  function parse(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Documento XML incorrecto');
    return doc;
  }
  function base64(s) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
  async function load(key) {
    if (!cache.has(key)) {
    const request = fetch('plantillas/' + key + '.json?v=3').then(r => {
        if (!r.ok) throw new Error('No se pudo cargar la plantilla'); return r.json();
      }).catch(e => { cache.delete(key); throw e; });
      cache.set(key, request);
    }
    return cache.get(key);
  }
  async function references(of) {
    const template = await load(resolve(of));
    return (template.illustrations || []).map(i => ({ w: i.w, h: i.h, data: base64(i.data), url: 'data:image/png;base64,' + i.data }));
  }
  async function apply(bytes, of, empresa, fecha, zipStore, hasLogo) {
    const template = await load(resolve(of)), files = unzipStored(bytes);
    const cover = parse(template.document), doc = parse(dec.decode(files.get('word/document.xml')));
    const body = doc.getElementsByTagNameNS(W, 'body')[0], source = cover.getElementsByTagNameNS(W, 'body')[0];
    const vals = values(of, empresa, fecha);
    Array.from(source.getElementsByTagNameNS(W, 't')).forEach(t => {
      t.textContent = t.textContent.replace(/\{\{(\w+)\}\}/g, (_, k) => vals[k] || '');
    });
    const nodes = Array.from(body.childNodes), first = nodes[0], fragment = doc.createDocumentFragment();
    const chunks = new Map(); let current = null;
    for (const n of nodes) {
      if (n.nodeType === 8 && /^GSA:/.test(n.nodeValue)) {
        current = n.nodeValue.slice(4); chunks.set(current, []);
      } else if (current && !(n.nodeType === 1 && n.localName === 'sectPr')) chunks.get(current).push(n);
    }
    if (!template.sections || template.sections.some(s => !chunks.has(s.key))) throw new Error('Plantilla incompleta');
    const sectionProperties = nodes.find(n => n.nodeType === 1 && n.localName === 'sectPr');
    if (chunks.has('cover')) {
      for (const n of chunks.get('cover')) fragment.appendChild(n.cloneNode(true));
    } else {
      if (hasLogo && first && first.nodeType === 1) fragment.appendChild(first.cloneNode(true));
      Array.from(source.childNodes).forEach(n => fragment.appendChild(doc.importNode(n, true)));
    }
    const p = doc.createElementNS(W, 'w:p'), run = doc.createElementNS(W, 'w:r'), br = doc.createElementNS(W, 'w:br');
    br.setAttributeNS(W, 'w:type', 'page'); run.appendChild(br); p.appendChild(run); fragment.appendChild(p);
    for (const section of template.sections) {
      const heading = parse(section.heading).documentElement;
      fragment.appendChild(doc.importNode(heading, true));
      for (const n of chunks.get(section.key)) fragment.appendChild(n.cloneNode(true));
    }
    while (body.firstChild) body.removeChild(body.firstChild);
    body.appendChild(fragment);
    if (sectionProperties) body.appendChild(sectionProperties);
    if (sectionProperties && window.GsaDiseno?.marca) {
      const header = doc.createElementNS(W, 'w:headerReference');
      header.setAttributeNS(W, 'w:type', 'default');
      header.setAttributeNS(R.slice(0,-1), 'r:id', 'rIdGsaWatermark');
      sectionProperties.insertBefore(header, sectionProperties.firstChild);
      const mark = base64(GsaDiseno.marca.split(',')[1]);
      files.set('word/media/gsa-marca.png', mark);
      const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <w:hdr xmlns:w="${W}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="${R.slice(0,-1)}" xmlns:w10="urn:schemas-microsoft-com:office:word">
        <w:p><w:r><w:pict><v:shape id="GsaWatermark" coordsize="21600,21600" path="m0,0l21600,0,21600,21600,0,21600xe" o:spt="75"
        style="position:absolute;margin-left:0;margin-top:0;width:400pt;height:222pt;z-index:-251658240;mso-position-horizontal:center;mso-position-horizontal-relative:page;mso-position-vertical:center;mso-position-vertical-relative:page" o:allowincell="f">
        <v:imagedata r:id="rId1" o:title="Marca de agua GSA"/><w10:wrap type="none"/></v:shape></w:pict></w:r></w:p></w:hdr>`;
      files.set('word/headerGsa.xml', enc.encode(headerXml));
      files.set('word/_rels/headerGsa.xml.rels', enc.encode(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}image" Target="media/gsa-marca.png"/></Relationships>`));
    }
    files.set('word/document.xml', enc.encode(new XMLSerializer().serializeToString(doc)));
    const rel = parse(dec.decode(files.get('word/_rels/document.xml.rels')));
    const types = parse(dec.decode(files.get('[Content_Types].xml')));
    const partTypes = {
      'styles.xml': ['styles', 'application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml'],
      'numbering.xml': ['numbering', 'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml'],
      'fontTable.xml': ['fontTable', 'application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml'],
      'theme/theme1.xml': ['theme', 'application/vnd.openxmlformats-officedocument.theme+xml']
    };
    if (files.has('word/headerGsa.xml')) {
      const r = rel.createElementNS(P, 'Relationship');
      r.setAttribute('Id', 'rIdGsaWatermark'); r.setAttribute('Type', R + 'header'); r.setAttribute('Target', 'headerGsa.xml'); rel.documentElement.appendChild(r);
      const t = types.createElementNS(C, 'Override'); t.setAttribute('PartName', '/word/headerGsa.xml');
      t.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml'); types.documentElement.appendChild(t);
    }
    Object.entries(template.parts).forEach(([name, data]) => {
      if (!partTypes[name]) return;
      const [kind, mime] = partTypes[name];
      files.set('word/' + name, base64(data));
      const r = rel.createElementNS(P, 'Relationship');
      r.setAttribute('Id', 'rIdCover' + kind); r.setAttribute('Type', R + kind); r.setAttribute('Target', name);
      rel.documentElement.appendChild(r);
      const t = types.createElementNS(C, 'Override');
      t.setAttribute('PartName', '/word/' + name); t.setAttribute('ContentType', mime); types.documentElement.appendChild(t);
    });
    files.set('word/_rels/document.xml.rels', enc.encode(new XMLSerializer().serializeToString(rel)));
    files.set('[Content_Types].xml', enc.encode(new XMLSerializer().serializeToString(types)));
    return zipStore(Array.from(files, ([name, data]) => ({ name, data })));
  }
  window.GsaPlantillas = { labels, names, headings, resolve, values, references, apply };
})();
