// data.js — origen unico de verdad de los talleres.
// Reemplaza este contenido por los datos reales del congreso.
// Campos: id (unico, estable), titulo, dia (ISO), franja, ponente, descripcion, sala, cupo, lleno.
const WORKSHOPS = [
  // Lunes 15
  { id: 'landing-cc', titulo: 'Crea tu landing page con Claude Code', dia: '2026-06-15', franja: '09:00-10:30', ponente: 'Enrique Ramírez', descripcion: 'Construye y despliega una landing en una sesión.', sala: 'Salón 101', cupo: 15, lleno: false },
  { id: 'intro-python', titulo: 'Introducción a Python', dia: '2026-06-15', franja: '09:00-10:30', ponente: 'Ana López', descripcion: 'Primeros pasos con Python.', sala: 'Sala 102', cupo: 20, lleno: false },
  { id: 'diseno-ux', titulo: 'Diseño UX', dia: '2026-06-15', franja: '11:00-12:30', ponente: 'Marta Ruiz', descripcion: 'Fundamentos de experiencia de usuario.', sala: 'Sala 103', cupo: 25, lleno: false },
  { id: 'git-github', titulo: 'Git & GitHub', dia: '2026-06-15', franja: '11:00-12:30', ponente: 'Carlos Díaz', descripcion: 'Control de versiones en equipo.', sala: 'Sala 102', cupo: 18, lleno: true },

  // Martes 16
  { id: 'sql-basico', titulo: 'SQL básico', dia: '2026-06-16', franja: '09:00-10:30', ponente: 'Luis Gómez', descripcion: 'Consultas esenciales.', sala: 'Sala 103', cupo: 15, lleno: true },
  { id: 'apis-rest', titulo: 'APIs REST', dia: '2026-06-16', franja: '09:00-10:30', ponente: 'Sofía Pérez', descripcion: 'Diseña y consume APIs.', sala: 'Sala 101', cupo: 15, lleno: false },
  { id: 'ia-gen', titulo: 'IA generativa', dia: '2026-06-16', franja: '11:00-12:30', ponente: 'Pablo Sanz', descripcion: 'Modelos generativos en la práctica.', sala: 'Salón 101', cupo: 30, lleno: false },
  { id: 'cloud-101', titulo: 'Cloud 101', dia: '2026-06-16', franja: '11:00-12:30', ponente: 'Elena Mora', descripcion: 'Introducción a la nube.', sala: 'Sala 102', cupo: 22, lleno: false },

  // Miércoles 17
  { id: 'testing', titulo: 'Testing automatizado', dia: '2026-06-17', franja: '09:00-10:30', ponente: 'Jorge Vidal', descripcion: 'Escribe tests que importan.', sala: 'Sala 103', cupo: 16, lleno: false },
  { id: 'docker', titulo: 'Docker desde cero', dia: '2026-06-17', franja: '09:00-10:30', ponente: 'Nuria Cano', descripcion: 'Contenedores en tu flujo.', sala: 'Sala 102', cupo: 18, lleno: false },
  { id: 'carrera-tech', titulo: 'Tu carrera tech', dia: '2026-06-17', franja: '11:00-12:30', ponente: 'David Roca', descripcion: 'Cómo crecer profesionalmente.', sala: 'Salón 101', cupo: 40, lleno: false },
  { id: 'networking', titulo: 'Networking efectivo', dia: '2026-06-17', franja: '11:00-12:30', ponente: 'Laura Gil', descripcion: 'Conecta con la comunidad.', sala: 'Sala 103', cupo: 30, lleno: false },
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { WORKSHOPS };
}
