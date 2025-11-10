from flask import Flask, render_template, request, jsonify, redirect, url_for, session
from faker import Faker
import random, math

app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = "supersecretkey_for_sessions_2025"

fake = Faker('es_ES')

# --- Médicos (med001..med060 -> doc1pass..doc60pass)
medicos = []
for i in range(60):
    idx = i+1
    medicos.append({
        "username": f"med{idx:03d}",
        "password": f"doc{idx}pass",
        "nombre": fake.name()
    })

# --- Diagnósticos y tratamientos (listas de referencia)
diagnosticos_ref = [
    "Hipertensión Arterial", "Diabetes Tipo 2", "Insuficiencia Cardíaca",
    "EPOC", "Asma", "Infarto Agudo de Miocardio", "Accidente Cerebrovascular",
    "Neumonía", "Anemia", "Osteoporosis", "Artritis Reumatoide", "Parkinson",
    "Alzheimer", "Depresión Mayor", "Migraña Crónica", "Cáncer de Mama",
    "Cáncer de Pulmón", "Enfermedad Renal Crónica", "Hepatitis B", "Obesidad",
    "Hipotiroidismo", "Hipertiroidismo", "Infección Urinaria", "Apendicitis",
    "Fractura de Fémur", "Bronquitis Crónica", "Fibromialgia", "Colitis"
]

tratamientos_ref = [
    "Metformina", "Insulina", "Betabloquantes", "Diuréticos", "Inhalador corticosteroide",
    "Estatina", "Antibiótico", "Anticoagulante", "Antidepresivo", "Quimioterapia",
    "Radioterapia", "Cirugía", "Fisioterapia", "Oxigenoterapia", "Suplementos de hierro"
]

pruebas_ref = ["Analítica sanguínea", "Electrocardiograma", "Radiografía de tórax",
               "Resonancia magnética", "Ecografía", "Prueba de esfuerzo", "Cultivo de orina"]

# --- Generar 500 pacientes con datos y series para gráficas
pacientes = []
for i in range(500):
    pid = i + 1
    nombre = fake.name()
    fecha_nac = fake.date_of_birth(minimum_age=0, maximum_age=95).isoformat()
    medico = random.choice(medicos)["username"]

    pres_s = [random.randint(110,160) for _ in range(10)]
    pres_d = [random.randint(70,100) for _ in range(10)]
    spo2 = [random.randint(90,100) for _ in range(10)]
    # ECG: simulated waveform samples
    ecg = [round(0.7 + math.sin(j/6.0)*0.2 + random.uniform(-0.05,0.05), 3) for j in range(60)]

    diag_count = random.randint(1,3)
    diags = random.sample(diagnosticos_ref, diag_count)
    tr_count = random.randint(1,2)
    trats = [random.choice(tratamientos_ref) + f" ({random.randint(5,30)} mg)" for _ in range(tr_count)]
    pruebas = random.sample(pruebas_ref, random.randint(0,3))

    pacientes.append({
        "paciente_id": pid,
        "nombre": nombre,
        "fecha_nacimiento": fecha_nac,
        "medico": medico,
        "diagnosticos": diags,
        "tratamientos": trats,
        "pruebas": pruebas,
        "presion_sistolica": pres_s,
        "presion_diastolica": pres_d,
        "spo2": spo2,
        "ecg": ecg
    })

# --- Rutas web ---
@app.route('/')
def index():
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')
    # POST JSON expected
    data = request.get_json(force=True)
    username = data.get('username')
    password = data.get('password')
    medico = next((m for m in medicos if m['username'] == username and m['password'] == password), None)
    if medico:
        session['username'] = medico['username']
        session['nombre_medico'] = medico['nombre']
        return jsonify({"success": True})
    return jsonify({"error": "Usuario o contraseña incorrectos"}), 401

@app.route('/dashboard')
def dashboard():
    if 'username' not in session:
        return redirect(url_for('login'))
    return render_template('dashboard.html', nombre_medico=session.get('nombre_medico'))

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

# --- API: pacientes del médico logado
@app.route('/api/pacientes')
def api_pacientes():
    if 'username' not in session:
        return jsonify([]), 401
    user = session['username']
    # Devolver resumen de pacientes asignados
    result = [{
        "paciente_id": p["paciente_id"],
        "nombre": p["nombre"],
        "fecha_nacimiento": p["fecha_nacimiento"],
        "diagnostico_principal": p["diagnosticos"][0] if p["diagnosticos"] else "N/A"
    } for p in pacientes if p["medico"] == user]
    return jsonify(result)

@app.route('/api/paciente/<int:pid>')
def api_paciente(pid):
    if 'username' not in session:
        return jsonify({"error":"No autorizado"}), 401
    p = next((x for x in pacientes if x["paciente_id"] == pid), None)
    if not p:
        return jsonify({"error":"Paciente no encontrado"}), 404
    return jsonify(p)

@app.route('/api/analiticas')
def api_analiticas():
    if 'username' not in session:
        return jsonify({}), 401
    # Agregados simples sobre pacientes del médico
    user = session['username']
    mis = [p for p in pacientes if p["medico"] == user]
    diag_count = {}
    riesgo = {"Bajo":0,"Medio":0,"Alto":0}
    for p in mis:
        for d in p["diagnosticos"]:
            diag_count[d] = diag_count.get(d,0) + 1
        riesgo[random.choice(list(riesgo.keys()))] += 1
    return jsonify({"diagnosticos": diag_count, "riesgo_reingreso": riesgo})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
