/* =====================================================================
   NUBE · módulo común
   Sesión única, permisos por app y acceso a los repositorios privados
   de datos en GitHub. Lo usan la casa (index.html) y el puente de las
   apps que viven aquí (puente.js).
   ===================================================================== */
// Versión de trabajo (artefacto "NUBE · fuentes" en Claude): fuera de github.io NUBE corre con un GitHub
// de prueba (prueba/simulador.js, que solo existe en el artefacto). En josegosain.github.io no hace nada.
(function () {
  try {
    const yo = document.currentScript;
    if (yo && yo.src && !window.NUBE_PRUEBA && !/\.github\.io$/i.test(location.hostname) && /^https?:$/.test(location.protocol))
      document.write('<script src="' + new URL('../../prueba/simulador.js', yo.src).href + '"><\/script>');
  } catch (e) { /* sin acción */ }
})();
(function () {
  'use strict';
  const CFG = {
    // Dueño de los repositorios: sale de la dirección de la página (usuario.github.io),
    // así NUBE sigue funcionando si los repositorios cambian de cuenta u organización
    OWNER: (() => { try { const m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname); return m ? m[1] : 'josegosain'; } catch (e) { return 'josegosain'; } })(),
    REPO_DATOS: 'tableros-cyc-datos',          // privado: directorio, Reporte, Evaluación, archivos
    BRANCH: 'main',
    SESION: 'tableros_cyc_sesion_v1',          // { nombre, token }
    PERMISOS: 'tableros_cyc_permisos_v1',      // { persona, apps:{id:rol}, admin }
    // Sesiones de las apps que viven en sus propios repositorios (inicio de sesión único)
    SESION_PIPELINE: 'pipeline_construccion_acceso',      // { iniciales, token }
    SESION_PRESUPUESTO: 'presupuesto2027_sesion_v1'       // { user, token }
  };

  // Catálogo de apps. Lo editable (estado, ruta a Datacreto, descripción) vive en directorio.json
  const APPS = [
    { id: 'agenda-dir', grupo: 'Agenda', nombre: 'Agenda 2027', area: 'Dirección', icono: 'seguridad',
      desc: 'Calendario, cuenta regresiva, roadmap y entregables de Enrique y Daniela', url: 'agenda-direccion/', repo: CFG.REPO_DATOS, ruta: 'agenda', privado: 'agenda/agenda.html',
      memoria: { clave: 'agenda_direccion_v1', ruta: 'agenda/agenda_datos.json' }, estado: 'En uso', datacreto: 'Por enviar' },
    // El Pipeline ya no es apartado propio: es la primera pestaña de cada negocio (se queda para permisos y sesión)
    { id: 'pipeline', oculto: true, nombre: 'Pipeline', area: 'Negocios', icono: 'pipeline',
      desc: 'Obras, licitaciones, mensualizado y presupuesto 2027', url: '/pipeline-construccion/', repo: 'pipeline-datos', ruta: 'data.json',
      estado: 'En uso', datacreto: 'Por enviar' },
    { id: 'reporte', grupo: 'Negocios', negocio: 'Infraestructura Pesada', nombre: 'Constructor General', area: 'Infraestructura Pesada', icono: 'reporte',
      desc: 'Pipeline, chequeo semanal, resultados del mes, Best Estimate, capital de trabajo y Presupuesto 2027 con escenarios', url: 'reporte-construccion/', repo: CFG.REPO_DATOS, ruta: 'reporte-construccion', privado: 'reporte-construccion/reporte.html', extra: [{ ruta: 'reporte-construccion/chequeo.html', et: 'Nuevo chequeo semanal' }],
      estado: 'En uso', datacreto: 'Entregado a Alan' },
    { id: 'soluciones', grupo: 'Negocios', nombre: 'Constructor Especializado', area: 'Soluciones Integrales', icono: 'soluciones',
      desc: 'Colocación, Best Estimate, precios, capital de trabajo y Ppto. 2027', url: 'reporte-soluciones/', repo: CFG.REPO_DATOS, ruta: 'reporte-soluciones', privado: 'reporte-soluciones/reporte.html',
      estado: 'En construcción', datacreto: 'Por enviar' },
    { id: 'cn', grupo: 'Negocios', negocio: 'Cuentas Nacionales', nombre: 'Cuentas Nacionales', area: 'Cuentas Nacionales', icono: 'cn',
      desc: 'Pipeline, holdings, colocación, precios, Best Estimate y cartera', url: 'cuentas-nacionales/', repo: CFG.REPO_DATOS, ruta: 'cuentas-nacionales', privado: 'cuentas-nacionales/reporte.html',
      estado: 'En construcción', datacreto: 'Por enviar' },
    { id: 'presupuesto', oculto: true, nombre: 'Ppto. 2027 · Soluciones', area: 'Soluciones Integrales', icono: 'presupuesto',
      desc: 'Ppto 2027 por región, proyectos ancla y objetivos por plaza', url: '/presupuesto-2027/', repo: 'presupuesto-2027-datos', ruta: 'presupuesto.json',
      estado: 'En uso', datacreto: 'Por enviar' },
    // NODO (Soluciones Constructivas): visibilidad de cada obra en el flujo de NODO, de la propuesta al cierre administrativo
    { id: 'nodo', grupo: 'Negocios', nombre: 'NODO · Visibilidad de obras', area: 'Constructor Especializado', icono: 'nodo',
      desc: 'Dónde está cada obra en el flujo de NODO: etapa, actividad, responsable y SLA, por región y plaza', url: 'nodo/', repo: CFG.REPO_DATOS, ruta: 'nodo', privado: 'nodo/nodo.html',
      estado: 'En uso', datacreto: 'Por enviar' },
    { id: 'pep', grupo: 'Desarrollo de segmento', nombre: 'PEP/PEC', area: 'Desarrollo de segmento', icono: 'pep',
      desc: 'Plan Estratégico de Plaza 2027 · resultados del ejercicio nacional', url: 'pep/', repo: CFG.REPO_DATOS, ruta: 'pep', privado: 'pep/reporte.html',
      estado: 'En uso', datacreto: 'Por enviar' },
    { id: 'rae27', grupo: 'Desarrollo de segmento', nombre: 'RAE 2027', area: 'Desarrollo de segmento', icono: 'rae27',
      desc: 'Presentación de Construcción para la RAE 2027', url: 'rae27/', repo: CFG.REPO_DATOS, ruta: 'rae27', privado: 'rae27/rae27.html', adminEdita: true, enPartes: true,
      estado: 'En uso', datacreto: 'Por enviar' },
    { id: 'rac27', grupo: 'Desarrollo de segmento', nombre: 'RAC 2027', area: 'Desarrollo de segmento', icono: 'rae27',
      desc: 'Reunión Anual de Construcción 2027: seguridad, resultados 2026, objetivos 2027, juntas, contratos y lecciones aprendidas', url: 'rac27/', repo: CFG.REPO_DATOS, ruta: 'rac27', privado: 'rac27/rac27.html',
      estado: 'En uso', datacreto: 'Por enviar' },
    { id: 'seg-congruencia', grupo: 'Seguridad', nombre: 'Iniciativa Congruencia', area: 'Seguridad', icono: 'seguridad',
      desc: 'Ejerciendo liderazgo · rutinas de seguridad por gerente, ubicación y persona', url: 'seguridad-congruencia/', repo: CFG.REPO_DATOS, ruta: 'seguridad',
      privado: 'seguridad/congruencia.html', memoria: { clave: 'congruencia_construccion_v2', ruta: 'seguridad/congruencia_v2_datos.json' }, estado: 'En uso', datacreto: 'Por enviar' },
    { id: 'seg-agenda', grupo: 'Seguridad', nombre: 'Indicadores Leading', area: 'Seguridad', icono: 'seguridad',
      desc: 'Indicadores integrales VFL, NMHA y Toma 5 por gerencia, proyecto y jefe, y cuadre de personal meta', url: 'seguridad-agenda/', repo: CFG.REPO_DATOS, ruta: 'seguridad', privado: 'seguridad/agenda.html',
      memoria: { clave: 'agenda_lideres_v1', ruta: 'seguridad/agenda_datos.json' }, estado: 'En uso', datacreto: 'Por enviar' },
    { id: 'flota', grupo: 'Mantenimiento', nombre: 'Mapeo de flota', area: 'Mantenimiento', icono: 'flota',
      desc: 'Equipos por tipo, demanda del pipeline y propuesta de desincorporación', url: 'mapeo-flota/', repo: CFG.REPO_DATOS, ruta: 'mapeo-flota', privado: 'mapeo-flota/reporte.html',
      estado: 'En uso', datacreto: 'Por enviar' },
    // La presentación del mapeo es su propio apartado (antes era una pestaña): se ve a pantalla completa y entra con el permiso de Mapeo de flota
    { id: 'flota-pres', grupo: 'Mantenimiento', nombre: 'Presentación de flota', area: 'Mantenimiento', icono: 'flota', permisoDe: 'flota',
      desc: 'Presentación ejecutiva del mapeo de flota, a pantalla completa', url: 'presentacion-flota/', repo: CFG.REPO_DATOS, ruta: 'mapeo-flota', privado: 'mapeo-flota/presentacion.pdf', acepta: '.pdf',
      estado: 'En uso', datacreto: 'Por enviar' }
  ];
  // ---------- Índice de NUBE: Marco de gestión de Construcción, abierto por negocio ----------
  // Dos secciones fuera del marco (Agenda y Desarrollo de Segmento) y, dentro, los pilares del marco.
  // Cada entrada es un apartado o una pestaña de un negocio (se abre directo en esa pestaña).
  const NEGOCIOS = [
    { k: 'dir', t: 'Dirección', c: '#5b5f97', ab: 'D' },
    { k: 'cg', t: 'Constructor General', c: '#e2001a', ab: 'CG', app: 'reporte' },
    { k: 'ce', t: 'Constructor Especializado', c: '#e8701a', ab: 'CE', app: 'soluciones' },
    { k: 'cn', t: 'Cuentas Nacionales', c: '#1a9e9a', ab: 'CN', app: 'cn' }
  ];
  const FUERA = [
    { k: 'agenda', t: 'Agenda', apps: ['agenda-dir'] },
    { k: 'desarrollo', t: 'Desarrollo de Segmento', apps: ['rae27', 'rac27', 'pep'] }
  ];
  const PILARES = [
    { k: 'seg', t: 'Salud y Seguridad', c: '#3a8ef5', ang: -90 },
    { k: 'venta', t: 'Estrategia de venta', c: '#00205b', ang: -126 },
    { k: 'ejec', t: 'Ejecución de obra', c: '#0e3878', ang: -54 },
    { k: 'prov', t: 'Gestión de proveedores', c: '#174b8f', ang: 18 },
    { k: 'act', t: 'Manejo de activos', c: '#20599e', ang: 90 },
    { k: 'des', t: 'Desempeño del negocio', c: '#5f91c6', ang: 162 }
  ];
  // et = nombre común para juntar la misma pestaña de varios negocios en una fila (vista "Todos")
  const E_ = (pil, neg, app, pest, et) => ({ pil, neg, app, pest: pest || null, et: et || pest || null });
  const ENTRADAS = [
    E_('seg', 'dir', 'seg-congruencia'), E_('seg', 'dir', 'seg-agenda'),
    E_('venta', 'cg', 'reporte', 'Pipeline'), E_('venta', 'cn', 'cn', 'Pipeline'), E_('venta', 'ce', 'soluciones', 'Venta'),
    E_('venta', 'cn', 'cn', 'Holdings'), E_('venta', 'cn', 'cn', 'Colocación'), E_('venta', 'cn', 'cn', 'Precios y margen'),
    E_('ejec', 'cg', 'reporte', 'Chequeo semanal'), E_('ejec', 'ce', 'nodo'),
    E_('act', 'dir', 'flota'), E_('act', 'dir', 'flota-pres'),
    E_('des', 'cg', 'reporte', 'Históricos'), E_('des', 'ce', 'soluciones', 'Históricos'), E_('des', 'cn', 'cn', 'Resumen'),
    E_('des', 'ce', 'soluciones', 'Resultados Mes'),
    E_('des', 'cg', 'reporte', 'Best Estimate'), E_('des', 'ce', 'soluciones', 'Best Estimate'), E_('des', 'cn', 'cn', 'Best Estimate'),
    E_('des', 'ce', 'soluciones', 'Integral Concreto + Soluciones'),
    E_('des', 'cg', 'reporte', 'Gastos centrales'), E_('des', 'ce', 'soluciones', 'OPEX'),
    E_('des', 'cg', 'reporte', 'Capital de trabajo'), E_('des', 'ce', 'soluciones', 'Capital del trabajo', 'Capital de trabajo'), E_('des', 'cn', 'cn', 'Cartera y capital de trabajo', 'Capital de trabajo'),
    E_('des', 'cg', 'reporte', 'Ppto. 2027'), E_('des', 'ce', 'soluciones', 'Ppto. 2027'), E_('des', 'cn', 'cn', 'Ppto. 2027')
  ];
  const MARCO = { NEGOCIOS, FUERA, PILARES, ENTRADAS };

  const PROXIMAS = [
    { id: 'pec', nombre: 'PEC 2027', area: 'Construcción', desc: 'Plan de Estrategia de Construcción', estado: 'En construcción', datacreto: 'Con Alan' },
    { id: 'bitacora', nombre: 'Bitácora de obra', area: 'Construcción', desc: 'Control de proyecto y avances por obra', estado: 'En construcción', datacreto: '' },
    { id: 'iniciativas', nombre: 'Iniciativas Tecnológicas e IA', area: 'Estrategia 2027', desc: 'Log de iniciativas por dirección', estado: 'En construcción', datacreto: '' },
    { id: 'acuerdos', nombre: 'Seguimiento de acuerdos', area: 'Planeación', desc: 'Acuerdos accionables y precios de apoyo', estado: 'En construcción', datacreto: '' }
  ];

  // ---------- almacenamiento ----------
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k) || sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v, recordar) {
      try { localStorage.removeItem(k); sessionStorage.removeItem(k); (recordar === false ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); } catch (e) { /* sin acción */ }
    },
    del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* sin acción */ } }
  };

  // ---------- GitHub ----------
  function b64encodeBytes(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  const b64encode = txt => b64encodeBytes(new TextEncoder().encode(txt));
  function b64decodeBytes(b64) {
    const bin = atob(String(b64 || '').replace(/\s/g, ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const fetchNativo = window.fetch.bind(window);
  const realFetch = (url, opts) => (window.NUBE_PRUEBA ? window.NUBE_PRUEBA.fetch(url, opts) : fetchNativo(url, opts));

  function gh(token) {
    const H = extra => Object.assign({ Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, extra || {});
    const base = repo => `https://api.github.com/repos/${CFG.OWNER}/${repo}`;
    const cpath = p => p.split('/').map(encodeURIComponent).join('/');
    const err = (r, what) => { const e = new Error(`GitHub ${r.status} · ${what}`); e.status = r.status; return e; };
    return {
      async meta(repo, path) {        // { sha } o null si no existe
        const r = await realFetch(`${base(repo)}/contents/${cpath(path)}?ref=${CFG.BRANCH}`, { headers: H(), cache: 'no-store' });
        if (r.status === 404) return null;
        if (!r.ok) throw err(r, path);
        return r.json();
      },
      async texto(repo, path) {       // contenido en texto (sin límite de 1 MB) o null
        const r = await realFetch(`${base(repo)}/contents/${cpath(path)}?ref=${CFG.BRANCH}`, { headers: H({ Accept: 'application/vnd.github.raw+json' }), cache: 'no-store' });
        if (r.status === 404) return null;
        if (!r.ok) throw err(r, path);
        return r.text();
      },
      async json(repo, path) { const t = await this.texto(repo, path); return t === null ? null : JSON.parse(t); },
      async bytes(repo, path) {
        const r = await realFetch(`${base(repo)}/contents/${cpath(path)}?ref=${CFG.BRANCH}`, { headers: H({ Accept: 'application/vnd.github.raw+json' }), cache: 'no-store' });
        if (!r.ok) throw err(r, path);
        return new Uint8Array(await r.arrayBuffer());
      },
      async bytesEn(repo, path, ref) {  // el archivo como estaba en una versión (commit) anterior
        const r = await realFetch(`${base(repo)}/contents/${cpath(path)}?ref=${encodeURIComponent(ref)}`, { headers: H({ Accept: 'application/vnd.github.raw+json' }), cache: 'no-store' });
        if (!r.ok) throw err(r, path);
        return new Uint8Array(await r.arrayBuffer());
      },
      async lista(repo, path) {       // contenido de una carpeta ([] si no existe)
        const r = await realFetch(`${base(repo)}/contents/${cpath(path)}?ref=${CFG.BRANCH}`, { headers: H(), cache: 'no-store' });
        if (r.status === 404) return [];
        if (!r.ok) throw err(r, path);
        const j = await r.json();
        return Array.isArray(j) ? j : [];
      },
      // Guarda (crea o reemplaza). contenido: texto o Uint8Array. Reintenta si alguien guardó antes.
      async guardar(repo, path, contenido, mensaje) {
        const b64 = typeof contenido === 'string' ? b64encode(contenido) : b64encodeBytes(contenido);
        for (let i = 0; i < 4; i++) {
          const m = await this.meta(repo, path);
          const body = { message: mensaje, content: b64, branch: CFG.BRANCH };
          if (m && m.sha) body.sha = m.sha;
          const r = await realFetch(`${base(repo)}/contents/${cpath(path)}`, { method: 'PUT', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
          if (r.status === 409 || r.status === 422) { await new Promise(res => setTimeout(res, 600 * (i + 1))); continue; }
          if (!r.ok) throw err(r, path);
          return r.json();
        }
        throw new Error('GitHub no aceptó el guardado después de varios intentos');
      },
      // Lee-modifica-guarda un JSON con reintento (para registros que escriben varios a la vez)
      async actualizarJSON(repo, path, fn, mensaje) {
        for (let i = 0; i < 5; i++) {
          const m = await this.meta(repo, path);
          const actual = m ? JSON.parse(await this.texto(repo, path)) : null;
          const nuevo = fn(actual);
          const body = { message: mensaje, content: b64encode(JSON.stringify(nuevo, null, 1)), branch: CFG.BRANCH };
          if (m && m.sha) body.sha = m.sha;
          const r = await realFetch(`${base(repo)}/contents/${cpath(path)}`, { method: 'PUT', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
          if (r.status === 409 || r.status === 422) { await new Promise(res => setTimeout(res, 500 * (i + 1))); continue; }
          if (!r.ok) throw err(r, path);
          return nuevo;
        }
        throw new Error('GitHub no aceptó el guardado después de varios intentos');
      },
      async commits(repo, path, n) {
        const q = new URLSearchParams({ sha: CFG.BRANCH, per_page: String(n || 20) });
        if (path) q.set('path', path);
        const r = await realFetch(`${base(repo)}/commits?${q}`, { headers: H(), cache: 'no-store' });
        if (!r.ok) throw err(r, 'commits');
        return r.json();
      },
      async arbol(repo) {
        const r = await realFetch(`${base(repo)}/git/trees/${CFG.BRANCH}?recursive=1`, { headers: H(), cache: 'no-store' });
        if (!r.ok) throw err(r, 'árbol');
        return r.json();
      },
      async blob(repo, sha) {
        const r = await realFetch(`${base(repo)}/git/blobs/${sha}`, { headers: H(), cache: 'no-store' });
        if (!r.ok) throw err(r, 'blob');
        const j = await r.json();
        return b64decodeBytes(j.content);
      },
      async dispara(repo, workflow, inputs) {
        return realFetch(`${base(repo)}/actions/workflows/${workflow}/dispatches`, { method: 'POST', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify({ ref: CFG.BRANCH, inputs: inputs || {} }) });
      }
    };
  }

  // ---------- sesión y permisos ----------
  const sesion = () => ls.get(CFG.SESION);
  const permisos = () => ls.get(CFG.PERMISOS);
  function rolEn(app) {
    const p = permisos();
    if (!p) return null;
    const ap = APPS.find(x => x.id === app); if (ap && ap.permisoDe) app = ap.permisoDe;
    if (p.admin) return 'editar';
    // Quien administra ve todo; editar, solo donde se le dio permiso de editar
    // (o en los apartados marcados adminEdita, que solo carga quien administra)
    const a = APPS.find(x => x.id === app);
    if (p.editaTodo) return 'editar';   // quien actualiza NUBE sube versiones en todos los apartados
    // Consulta todo (VP, directores, gerentes): ve todos los apartados, también los que se agreguen después; edita solo donde se le dio Edita
    if (p.verTodo) return (p.apps || {})[app] === 'editar' ? 'editar' : 'ver';
    return (p.apps || {})[app] || (p.admin ? (a && a.adminEdita ? 'editar' : 'ver') : null);
  }
  // Pipeline de un solo negocio: pipeSolo = 'reporte' (Constructor General) o 'cn' (Cuentas Nacionales)
  const DIR_NEGOCIO = { reporte: 'Infraestructura Pesada', cn: 'Cuentas Nacionales' };
  function pipeEn(app) {
    const p = permisos(), r = rolEn('pipeline');
    if (!r || !p || !p.pipeSolo || p.admin || p.editaTodo || p.verTodo) return r;
    return p.pipeSolo === app ? r : null;
  }
  function cerrarSesion() {
    [CFG.SESION, CFG.PERMISOS, CFG.SESION_PIPELINE, CFG.SESION_PRESUPUESTO].forEach(ls.del);
  }
  // Escribe las sesiones de las apps a las que la persona tiene acceso (mismo dominio github.io)
  function sesionesApps(persona, token) {
    const ok = a => persona.admin || persona.editaTodo || persona.verTodo || (persona.apps || {})[a];
    // Sin iniciales capturadas, se arman con su nombre (Enrique Rodríguez Quintanilla → ERQ) para que el Pipeline no pida acceso aparte
    const ini = persona.ini || String(persona.nombre || '').split(/\s+/).filter(w => /^[A-ZÁÉÍÓÚÑ]/.test(w)).map(w => w[0]).join('').toUpperCase();
    if (ok('pipeline') && ini) ls.set(CFG.SESION_PIPELINE, { iniciales: ini, token });
    else ls.del(CFG.SESION_PIPELINE);
    if (ok('presupuesto') && persona.presupuesto) ls.set(CFG.SESION_PRESUPUESTO, { user: persona.presupuesto, token });
    else ls.del(CFG.SESION_PRESUPUESTO);
  }

  window.TABLEROS = { CFG, APPS, PROXIMAS, MARCO, ls, gh, sesion, permisos, rolEn, pipeEn, DIR_NEGOCIO, cerrarSesion, sesionesApps, b64encodeBytes, b64decodeBytes, realFetch };
})();
