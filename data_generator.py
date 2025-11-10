import pandas as pd
from faker import Faker
import random
import hashlib

def generate_hospital_data(num_medicos=50, num_pacientes=500):
    fake = Faker('es_ES')
    
 
    medicos_data = []
    especialidades = [
        "Cardiología", "Neurología", "Pediatría", "Oncología", 
        "Traumatología", "Dermatología", "Medicina Interna", 
        "Ginecología", "Oftalmología", "Urología"
    ]
    
    for i in range(1, num_medicos + 1):
        medico_id = f"M{i:03d}"
        password = f"doc{i}pass"
        hashed_password = hashlib.sha256(password.encode('utf-8')).hexdigest() 
        medicos_data.append({
            'medico_id': medico_id,
            'nombre': fake.name(),
            'especialidad': random.choice(especialidades),
            'hashed_password': hashed_password,
        })
    
 
    df_medicos = pd.DataFrame(medicos_data)
    medico_ids = df_medicos['medico_id'].tolist()
   
    pacientes_data = []
    
    for i in range(1, num_pacientes + 1):
        paciente_id = f"P{i:04d}"
        pacientes_data.append({
            'paciente_id': paciente_id,
            'nombre': fake.name(),
            'fecha_nacimiento': fake.date_of_birth(minimum_age=1, maximum_age=90).strftime('%Y-%m-%d'), 
            'genero': random.choice(['M', 'F', 'O']),
            'medico_id': random.choice(medico_ids), 
            'historia_clinica': fake.text(max_nb_chars=200),
        })
    

    df_pacientes = pd.DataFrame(pacientes_data) 

 
    df_pacientes['riesgo_reingreso'] = [random.choice(['Bajo', 'Medio', 'Alto']) for _ in range(num_pacientes)]
    
    
    
    diagnosticos_comunes = ["Neumonía", "Diabetes Tipo II", "Hipertensión", "Fractura de fémur", "Infección urinaria", "Apendicitis", "COVID-19", "Cáncer de mama", "Migraña crónica"]
    tratamientos_comunes = ["Antibióticos de amplio espectro", "Insulina diaria", "Dieta baja en sodio y ejercicio", "Cirugía y rehabilitación", "Analgésicos y descanso", "Quimioterapia y radiación"]
    pruebas_comunes = ["Análisis de sangre completo", "Radiografía de tórax", "Resonancia Magnética", "Electrocardiograma (ECG)", "Cultivo de orina", "Biopsia"]
    
    diagnosticos_data = []
    tratamientos_data = []
    pruebas_data = []
    id_diag, id_trat, id_prueba = 1, 1, 1
    
    for index, paciente in df_pacientes.iterrows(): 
       
        num_diagnosticos = random.randint(1, 3)
        for _ in range(num_diagnosticos):
            diagnosticos_data.append({
                'diagnostico_id': id_diag,
                'paciente_id': paciente['paciente_id'],
                'diagnostico_texto': random.choice(diagnosticos_comunes),
                'fecha_registro': fake.date_this_year().strftime('%Y-%m-%d'),
                'gravedad': random.choice(['Leve', 'Moderado', 'Grave']),
            })
            id_diag += 1
    
        num_tratamientos = random.randint(1, 2)
        for _ in range(num_tratamientos):
            tratamientos_data.append({
                'tratamiento_id': id_trat,
                'paciente_id': paciente['paciente_id'],
                'medicamento': fake.word().capitalize() + ' Forte',
                'tipo_tratamiento': random.choice(tratamientos_comunes),
                'dosis': f"{random.randint(1, 4)}mg cada 8h",
                'fecha_inicio': fake.date_this_month().strftime('%Y-%m-%d'),
            })
            id_trat += 1
    
      
        num_pruebas = random.randint(1, 3)
        for _ in range(num_pruebas):
            pruebas_data.append({
                'prueba_id': id_prueba,
                'paciente_id': paciente['paciente_id'],
                'nombre_prueba': random.choice(pruebas_comunes),
                'fecha_programada': fake.date_this_month(after_today=True).strftime('%Y-%m-%d'),
                'estado': random.choice(['Pendiente', 'Realizada', 'Cancelada']),
            })
            id_prueba += 1

    
    df_diagnosticos = pd.DataFrame(diagnosticos_data)
    df_tratamientos = pd.DataFrame(tratamientos_data)
    df_pruebas = pd.DataFrame(pruebas_data)
    
    return df_medicos, df_pacientes, df_diagnosticos, df_tratamientos, df_pruebas

df_medicos, df_pacientes, df_diagnosticos, df_tratamientos, df_pruebas = generate_hospital_data()