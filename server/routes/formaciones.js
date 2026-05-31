import { Router } from 'express';
import Formacion from '../models/formacion.js';
import Tropa from '../models/tropa.js';
import Hechizo from '../models/hechizo.js';

let router = Router();

// Listado general de formaciones (con filtros de búsqueda, tipo de unidad y ordenación)
router.get('/', async (req, res) => {
  try {
    const { buscar, tipoUnidad, orden } = req.query;
    let query = {};

    // Filtro de búsqueda por nombre o descripción (busqueda general)
    if (buscar) {
      query.$or = [
        { nombre: { $regex: buscar, $options: 'i' } },
        { descripcion: { $regex: buscar, $options: 'i' } }
      ];
    }

    // Filtro por tipo de unidad (solo tropas, solo hechizos o mixtas)
    if (tipoUnidad) {
      if (tipoUnidad === 'solo_tropas') {
        query['tropas.0'] = { $exists: true }; // Tiene al menos una tropa
        query['hechizos.0'] = { $exists: false }; // No tiene hechizos
      } else if (tipoUnidad === 'solo_hechizos') {
        query['tropas.0'] = { $exists: false }; // No tiene tropas
        query['hechizos.0'] = { $exists: true }; // Tiene al menos un hechizo
      } else if (tipoUnidad === 'mixtas') {
        query['tropas.0'] = { $exists: true }; // Tiene al menos una tropa
        query['hechizos.0'] = { $exists: true }; // Tiene al menos un hechizo
      }
    }

    // Ordenar por fecha de creación o alfabéticamente
    let ordenBusqueda = { fechaCreacion: -1 }; // -1 para recientes, 1 para antiguas
    if (orden === 'antiguas') {
      ordenBusqueda = { fechaCreacion: 1 };
    } else if (orden === 'alfabeticamente') {
      ordenBusqueda = { nombre: 1 };
    }

    // Ejecutamos la consulta filtrada y ordenada
    const resultado = await Formacion.find(query)
      .populate('tropas.tropa')
      .populate('hechizos.hechizo')
      .sort(ordenBusqueda);

    res.render('formaciones_listado', {
      formaciones: resultado,
      mensaje: req.query.mensaje || null,
      // Reenviamos los filtros aplicados a la vista para mantener los inputs rellenos
      filtros: { buscar, tipoUnidad, orden }
    });

  } catch (error) {
    res.render('error', { error: 'Error filtrando las formaciones de combate.' });
  }
});

// Formulario para crear formación
router.get('/nuevo', async (req, res) => {
  try {
    const tropas = await Tropa.find();
    const hechizos = await Hechizo.find();

    res.render('formaciones_nuevo', {
      tropas: tropas,
      hechizos: hechizos
    });
  } catch (error) {
    res.render('error', { error: 'Error cargando el formulario' });
  }
});

// Insertar formación
router.post('/insertar', (req, res) => {
  let nuevaFormacion = new Formacion({
    nombre: req.body.nombre,
    descripcion: req.body.descripcion,
    tropas: req.body.tropas || [],
    hechizos: req.body.hechizos || []
  });

  nuevaFormacion.save().then(resultado => {
    res.redirect(req.baseUrl + '?mensaje=Formación creada correctamente');
  }).catch(error => {
    res.render('error', {
      error: error.message || 'Error creando la formación'
    });
  });
});

// Formulario de edición
router.get('/editar/:id', async (req, res) => {
  try {
    const formacion = await Formacion.findById(req.params.id)
      .populate('tropas.tropa')
      .populate('hechizos.hechizo');
    
    const tropas = await Tropa.find();
    const hechizos = await Hechizo.find();

    if (formacion) {
      res.render('formaciones_editar', {
        formacion: formacion,
        tropas: tropas,
        hechizos: hechizos
      });
    } else {
      res.render('error', { error: 'Formación no encontrada' });
    }
  } catch (error) {
    res.render('error', { error: 'Error cargando la formación' });
  }
});

// Editar formación
router.put('/:id', async (req, res) => {
  try {
    const formacion = await Formacion.findById(req.params.id);

    if (!formacion) {
      return res.render('error', {
        error: 'Formación no encontrada'
      });
    }

    formacion.nombre = req.body.nombre;
    formacion.descripcion = req.body.descripcion;
    formacion.tropas = req.body.tropas || [];
    formacion.hechizos = req.body.hechizos || [];

    await formacion.save();

    res.redirect(req.baseUrl + '?mensaje=Formación modificada correctamente');
  } catch (error) {
    res.render('error', {
      error: error.message || 'Error modificando la formación'
    });
  }
});

// Borrar formación
router.delete('/:id', (req, res) => {
  Formacion.findByIdAndDelete(req.params.id)
    .then(resultado => {
      res.redirect(req.baseUrl + '?mensaje=Formación eliminada correctamente');
    })
    .catch(error => {
      res.render('error', {
        error: 'Error borrando la formación'
      });
    });
});

// Ficha de formación
router.get('/:id', (req, res) => {
  Formacion.findById(req.params.id)
    .populate('tropas.tropa')
    .populate('hechizos.hechizo')
    .then(resultado => {
      if (resultado) {
        res.render('formaciones_ficha', {
          formacion: resultado
        });
      } else {
        res.render('error', {
          error: 'Formación no encontrada'
        });
      }
    })
    .catch(error => {
      res.render('error', {
        error: 'Formación no encontrada'
      });
    });
});

export default router;