# 🏥 Hospital Management System - Dashboard & Data



Sistema de gestión hospitalaria diseñado para centralizar el control de pacientes, registros médicos y visualización de datos en tiempo real. Este proyecto combina un backend robusto en Python con una interfaz web dinámica.

---

## ✨ Características Principales

* **📊 Generación de Datos Dinámicos:** Incluye un módulo especializado (`data_generator.py`) para simular registros médicos y flujos de pacientes.
* **🖥️ Dashboard Administrativo:** Interfaz intuitiva para la gestión de camas, doctores y especialidades.
* **🚀 API Backend:** Desarrollada con Flask para un manejo eficiente de peticiones y lógica de negocio.
* **🎨 Diseño Responsivo:** Frontend optimizado utilizando plantillas dinámicas y estilos modernos.

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Backend** | Python (Flask) |
| **Frontend** | HTML5, CSS3, JavaScript |
| **Scripting** | Data Generator (Python) |
| **Dependencias** | Gestionadas vía `requirements.txt` |

---

## 📂 Estructura del Proyecto

```text
HOSPITAL_PROYECTO/
├── static/           # Archivos CSS, imágenes y scripts JS
├── templates/        # Vistas HTML (Jinja2 templates)
├── app.py            # Servidor Flask y rutas principales
├── data_generator.py # Script para generación de datos de prueba
├── requirements.txt  # Librerías y dependencias necesarias
└── README.md         # Documentación del sistema
