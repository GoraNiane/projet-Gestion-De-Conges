const express = require('express');
const mysql = require('mysql2');
const path = require('path');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
console.log('Views directory:', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'gestion_conges'
});

const EMPLOYEE_CODE = 'EMP001';

app.get('/conges', (req, res) => {
    db.query(
        'SELECT * FROM conges WHERE employee_code = ? ORDER BY start_date DESC',
        [EMPLOYEE_CODE],
        (err, result) => {
            if (err) throw err;
            res.render('demandes', { liste: result });
        }
    );
});

app.get('/conges/nouveau', (req, res) => {
    res.render('formulaire', { demande: null, erreurs: [] });
});

app.post('/conges', (req, res) => {
    const nom = req.body.employee_name;
    const debut = req.body.start_date;
    const fin = req.body.end_date;
    const motif = req.body.motif;

    let erreurs = [];
    if (debut > fin) erreurs.push('Date début > date fin');
    const duree = (new Date(fin) - new Date(debut)) / (1000 * 60 * 60 * 24) + 1;
    if (duree > 30) erreurs.push('Durée max 30 jours');

    if (erreurs.length > 0) {
        return res.render('formulaire', { demande: req.body, erreurs });
    }

    db.query(
        'INSERT INTO conges (employee_code, employee_name, start_date, end_date, motif, status) VALUES (?, ?, ?, ?, ?, "EN_ATTENTE")',
        [EMPLOYEE_CODE, nom, debut, fin, motif],
        (err) => {
            if (err) throw err;
            res.redirect('/conges');
        }
    );
});

app.get('/conges/:id/modifier', (req, res) => {
    const id = req.params.id;
    db.query('SELECT * FROM conges WHERE id = ?', [id], (err, result) => {
        if (err) throw err;
        const demande = result[0];
        if (!demande || demande.status !== 'EN_ATTENTE') {
            return res.redirect('/conges');
        }
        res.render('formulaire', { demande, erreurs: [] });
    });
});

app.post('/conges/:id', (req, res) => {
    const id = req.params.id;
    const nom = req.body.employee_name;
    const debut = req.body.start_date;
    const fin = req.body.end_date;
    const motif = req.body.motif;

    let erreurs = [];
    if (debut > fin) erreurs.push('Date début > date fin');
    const duree = (new Date(fin) - new Date(debut)) / (1000 * 60 * 60 * 24) + 1;
    if (duree > 30) erreurs.push('Durée max 30 jours');

    if (erreurs.length > 0) {
        return res.render('formulaire', { demande: { ...req.body, id }, erreurs });
    }

    db.query(
        'UPDATE conges SET employee_name = ?, start_date = ?, end_date = ?, motif = ? WHERE id = ? AND status = "EN_ATTENTE"',
        [nom, debut, fin, motif, id],
        (err) => {
            if (err) throw err;
            res.redirect('/conges');
        }
    );
});

app.post('/conges/:id/supprimer', (req, res) => {
    const id = req.params.id;
    db.query('DELETE FROM conges WHERE id = ? AND status = "EN_ATTENTE"', [id], (err) => {
        if (err) throw err;
        res.redirect('/conges');
    });
});

app.listen(3000, () => {
    console.log('Serveur lancé sur http://localhost:3000');
});
