const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

// Importar la configuración de la base de datos

const db = require('./config/database');
const app = express();
const PORT = process.env.PORT || 3003;

// Middleware

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '../frontend')));


// ==================== RUTA PARA SOLICITAR ANALÍTICO ====================
// PEGA esto AL PRINCIPIO de tus rutas, después de los middleware:

// ==================== RUTA TEMPORAL DE PRUEBA ====================




// Cargar TODAS las rutas

console.log('🔄 Cargando rutas...');
app.use('/api/auth', require('./routes/auth'));
app.use('/api/estudiantes', require('./routes/estudiantes'));
app.use('/api/materias', require('./routes/materias'));
app.use('/api/carreras', require('./routes/carreras')); // ✅ NUEVO
console.log('✅ Rutas esenciales cargadas');

// ==================== RUTAS DE CARRERAS - MANTENER TEMPORALMENTE ====================

app.use('/api', require('./routes/analiticos'));
console.log('✅ Rutas esenciales cargadas');
// Obtener todas las carreras

app.get('/api/carreras-backup', async (req, res) => { // ✅ CAMBIÉ EL NOMBRE
    try {
        console.log('📡 Solicitando carreras desde la base de datos...');
        const result = await db.query('SELECT * FROM carreras ORDER BY nombre');
            res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error('❌ Error al obtener carreras:', error);
        res.status(500).json({
            success: false,
            error: 'Error al conectar con la base de datos'
        });
    }
});



// Obtener carrera por ID

app.get('/api/carreras-backup/:id', async (req, res) => { // ✅ CAMBIÉ EL NOMBRE
    try {
        const { id } = req.params;
        const result = await db.query('SELECT * FROM carreras WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Carrera no encontrada'
            });
        }
        res.json({
           success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('❌ Error al obtener carrera:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// Crear nueva carrera
app.post('/api/carreras-backup', async (req, res) => { // ✅ CAMBIÉ EL NOMBRE
    try {
        const { resolucion, nombre, horas } = req.body;
        console.log('💾 Guardando carrera en la base de datos:', { resolucion, nombre, horas });
        // Verificar si ya existe una carrera con la misma resolución
        const carreraExistente = await db.query(
            'SELECT id FROM carreras WHERE resolucion = $1',
            [resolucion]
        );

        if (carreraExistente.rows.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Ya existe una carrera con esa resolución'
            });
        }
        const result = await db.query(
            'INSERT INTO carreras (resolucion, nombre, horas) VALUES ($1, $2, $3) RETURNING *',
            [resolucion, nombre, horas]
        );
        res.json({
            success: true,
            data: result.rows[0],
            message: 'Carrera creada correctamente'
        });
    } catch (error) {
        console.error('❌ Error al crear carrera:', error);
        res.status(500).json({
            success: false,
            error: 'Error al guardar en la base de datos'
        });
    }
});

// Actualizar carrera
app.put('/api/carreras-backup/:id', async (req, res) => { // ✅ CAMBIÉ EL NOMBRE
    try {
        const { id } = req.params;
        const { resolucion, nombre, horas } = req.body;

        // Verificar si la carrera existe
        const carreraExistente = await db.query(
            'SELECT id FROM carreras WHERE id = $1',
            [id]
        );
        if (carreraExistente.rows.length === 0) {
            return res.status(404).json({
               success: false,
                error: 'Carrera no encontrada'
            });
        }
        // Verificar si ya existe otra carrera con la misma resolución
        const resolucionExistente = await db.query(
            'SELECT id FROM carreras WHERE resolucion = $1 AND id != $2',
            [resolucion, id]
        );
        if (resolucionExistente.rows.length > 0) {
            return res.status(400).json({
               success: false,
                error: 'Ya existe otra carrera con esa resolución'
            });
        }
        const result = await db.query(
            `UPDATE carreras
             SET resolucion = $1, nombre = $2, horas = $3, updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 RETURNING *`,
            [resolucion, nombre, horas, id]
        );
        res.json({
            success: true,
            data: result.rows[0],
            message: 'Carrera actualizada correctamente'
        });
    } catch (error) {
        console.error('❌ Error al actualizar carrera:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// ✅ ELIMINAR CARRERA - RUTA QUE FALTABA
app.delete('/api/carreras-backup/:id', async (req, res) => { // ✅ CAMBIÉ EL NOMBRE
    try {
        const { id } = req.params;
        console.log('🗑️ Eliminando carrera ID:', id);
        // Verificar si la carrera existe
        const carreraExistente = await db.query(
            'SELECT id FROM carreras WHERE id = $1',
            [id]
        );
        if (carreraExistente.rows.length === 0) {
            return res.status(404).json({
               success: false,
                error: 'Carrera no encontrada'
            });
        }
        // Verificar si hay estudiantes en esta carrera
        const estudiantesEnCarrera = await db.query(
            'SELECT id FROM estudiantes WHERE carrera_id = $1 LIMIT 1',
            [id]
        );
        if (estudiantesEnCarrera.rows.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'No se puede eliminar la carrera porque tiene estudiantes asociados'
            });
        }

        // Verificar si hay materias en esta carrera
        const materiasEnCarrera = await db.query(
            'SELECT id FROM materias WHERE carrera_id = $1 LIMIT 1',
            [id]
        );
        if (materiasEnCarrera.rows.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'No se puede eliminar la carrera porque tiene materias asociadas'
            });
        }
        // Eliminar la carrera
        await db.query('DELETE FROM carreras WHERE id = $1', [id]);
        res.json({
            success: true,
            message: 'Carrera eliminada correctamente'
        });
    } catch (error) {
       console.error('❌ Error al eliminar carrera:', error);
 
       // Manejar error de clave foránea
        if (error.code === '23503') {
            return res.status(400).json({
                success: false,
                error: 'No se puede eliminar la carrera porque tiene registros relacionados'
            });
        }

      

        res.status(500).json({

            success: false,

            error: 'Error interno del servidor'

        });

    }

});



// ==================== RUTAS ADICIONALES PARA ESTUDIANTES Y MATERIAS ====================



// ✅ ELIMINAR ESTUDIANTE

app.delete('/api/estudiantes-backup/:id', async (req, res) => { // ✅ CAMBIÉ EL NOMBRE

    try {

        const { id } = req.params;

        console.log('🗑️ Eliminando estudiante ID:', id);



        // Verificar si el estudiante existe

        const estudianteExistente = await db.query(

            'SELECT id FROM estudiantes WHERE id = $1',

            [id]

        );



        if (estudianteExistente.rows.length === 0) {

            return res.status(404).json({

                success: false,

                error: 'Estudiante no encontrado'

            });

        }



        // Eliminar el estudiante

        await db.query('DELETE FROM estudiantes WHERE id = $1', [id]);



        res.json({

            success: true,

            message: 'Estudiante eliminado correctamente'

        });

    } catch (error) {

        console.error('❌ Error al eliminar estudiante:', error);

       

        if (error.code === '23503') {

            return res.status(400).json({

                success: false,

                error: 'No se puede eliminar el estudiante porque tiene registros relacionados'

            });

        }

       

        res.status(500).json({

            success: false,

            error: 'Error interno del servidor'

        });

    }

});



// ✅ ELIMINAR MATERIA

app.delete('/api/materias-backup/:id', async (req, res) => { // ✅ CAMBIÉ EL NOMBRE

    try {

        const { id } = req.params;

        console.log('🗑️ Eliminando materia ID:', id);



        // Verificar si la materia existe

        const materiaExistente = await db.query(

            'SELECT id FROM materias WHERE id = $1',

            [id]

        );



        if (materiaExistente.rows.length === 0) {

            return res.status(404).json({

                success: false,

                error: 'Materia no encontrada'

            });

        }



        // Verificar si hay calificaciones en esta materia

        const calificacionesEnMateria = await db.query(

            'SELECT id FROM calificaciones WHERE materia_id = $1 LIMIT 1',

            [id]

        );



        if (calificacionesEnMateria.rows.length > 0) {

            return res.status(400).json({

                success: false,

                error: 'No se puede eliminar la materia porque tiene calificaciones asociadas'

            });

        }



        // Eliminar la materia

        await db.query('DELETE FROM materias WHERE id = $1', [id]);



        res.json({

            success: true,

            message: 'Materia eliminada correctamente'

        });

    } catch (error) {

        console.error('❌ Error al eliminar materia:', error);

       

        if (error.code === '23503') {

            return res.status(400).json({

                success: false,

                error: 'No se puede eliminar la materia porque tiene registros relacionados'

            });

        }

       

        res.status(500).json({

            success: false,

            error: 'Error interno del servidor'

        });

    }

});



// Ruta de salud

app.get('/api/health', async (req, res) => {

    try {

        // Probar conexión a la base de datos

        await db.query('SELECT 1');

       

        res.json({

            success: true,

            message: 'Sistema y base de datos funcionando correctamente',

            database: 'Conectado a PostgreSQL',

            timestamp: new Date().toISOString()

        });

    } catch (error) {

        res.json({

            success: false,

            message: 'Sistema funcionando pero sin conexión a base de datos',

            database: 'Desconectado',

            error: error.message,

            timestamp: new Date().toISOString()

        });

    }

});



// Ruta para el frontend

app.get('*', (req, res) => {

    res.sendFile(path.join(__dirname, '../frontend/index.html'));

});



app.listen(PORT, () => {

    console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);

    console.log(`📚 Sistema Estudiantil IES N° 2 Humahuaca`);

    console.log(`🗄️  Base de datos: ${process.env.DB_NAME || 'No configurada'}`);

    console.log('🔑 Usa: admin / 1234');

    console.log('✅ Ruta DIRECTA de analíticos activada');

   

    // Probar conexión a la base de datos al iniciar

    setTimeout(async () => {

        try {

            await db.query('SELECT 1');

            console.log('✅ Conectado a PostgreSQL correctamente');

        } catch (error) {

            console.log('❌ Error conectando a PostgreSQL:', error.message);

            console.log('💡 Verifica:');

            console.log('   - Que PostgreSQL esté ejecutándose');

            console.log('   - El archivo .env tenga la configuración correcta');

            console.log('   - Usuario y contraseña de PostgreSQL sean correctos');

        }

    }, 1000);

});