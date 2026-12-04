/**
 * Capa de datos (modelo) de la To-Do List App.
 * Guarda las tareas en localStorage del navegador, de modo que
 * la información persiste aunque se cierre o recargue la página.
 *
 * Estructura de una tarea:
 * {
 *   id: string,            // identificador único
 *   title: string,         // nombre de la tarea
 *   description: string,   // descripción
 *   type: 'trabajo' | 'casa' | 'negocios',
 *   completed: boolean,    // estado
 *   createdAt: string,     // fecha ISO de creación
 *   completedAt: string|null
 * }
 */
const TaskStore = (() => {
  const KEY = 'todo-app.tasks.v1';
  const TYPES = ['trabajo', 'casa', 'negocios'];
  let memoryFallback = [];

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return memoryFallback;
    }
  }

  function write(tasks) {
    memoryFallback = tasks;
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch (e) { /* sin almacenamiento: se queda en memoria */ }
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  return {
    TYPES,

    all() {
      return read().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    get(id) {
      return read().find(t => t.id === id) || null;
    },

    add({ title, description, type }) {
      title = (title || '').trim();
      description = (description || '').trim();
      if (!title) throw new Error('El nombre es obligatorio');
      if (!description) throw new Error('La descripción es obligatoria');
      if (!TYPES.includes(type)) throw new Error('Tipo inválido');
      const task = {
        id: newId(), title, description, type,
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null
      };
      const tasks = read();
      tasks.push(task);
      write(tasks);
      return task;
    },

    setCompleted(id, completed) {
      const tasks = read();
      const t = tasks.find(x => x.id === id);
      if (!t) return null;
      t.completed = completed;
      t.completedAt = completed ? new Date().toISOString() : null;
      write(tasks);
      return t;
    },

    remove(id) {
      write(read().filter(t => t.id !== id));
    },

    stats() {
      const tasks = read();
      const done = tasks.filter(t => t.completed).length;
      const byType = {};
      TYPES.forEach(ty => {
        byType[ty] = tasks.filter(t => t.type === ty && !t.completed).length;
      });
      return { total: tasks.length, done, pending: tasks.length - done, byType };
    },

    /** Carga tareas de ejemplo solo la primera vez que se abre la app. */
    seedIfFirstRun() {
      try {
        if (localStorage.getItem(KEY + '.seeded')) return;
        localStorage.setItem(KEY + '.seeded', '1');
      } catch (e) { return; }
      if (read().length) return;
      [
        { title: 'Preparar informe mensual', description: 'Consolidar los indicadores de noviembre y enviarlos al supervisor antes del viernes.', type: 'trabajo' },
        { title: 'Comprar víveres', description: 'Leche, huevos, pan, frutas y verduras para la semana.', type: 'casa' },
        { title: 'Llamar al proveedor', description: 'Negociar precio de la próxima orden de compra y confirmar fecha de entrega.', type: 'negocios' }
      ].forEach(t => this.add(t));
    }
  };
})();
