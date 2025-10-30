document.addEventListener('DOMContentLoaded', () => {

    // --- LÓGICA DE PESTAÑAS ---
    const tabs = document.querySelectorAll('.tab-link');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Quitar 'active' de todas las pestañas y contenidos
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            // Añadir 'active' a la pestaña clickeada y su contenido
            tab.classList.add('active');
            document.getElementById(tab.dataset.target).classList.add('active');
        });
    });

    // --- LÓGICA DEL BUSCADOR DE GATOS ---
    const catForm = document.getElementById('cat-form');
    const catResults = document.getElementById('cat-results');
    const GQL_ENDPOINT = '/graphql'; // <-- ¡IMPORTANTE! Cambia esto a tu endpoint de GraphQL

    catForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const catId = document.getElementById('cat-id').value;
        if (!catId) {
            displayCatError("Por favor, ingresa un ID de gato.");
            return;
        }

        // 1. Obtener los campos seleccionados de los checkboxes
        const selectedFields = getSelectedCheckboxes('cat_field');
        if (selectedFields.length === 0) {
            displayCatError("Por favor, selecciona al menos una característica.");
            return;
        }

        // 2. Construir la consulta de GraphQL dinámicamente
        const query = buildCatQuery(catId, selectedFields);
        
        console.log("Enviando consulta GraphQL:", query);

        try {
            // 3. (Simulado) Llamar al backend de GraphQL
            // Reemplaza esto con tu llamada fetch real
            const data = await mockFetchCatData(catId, selectedFields); 

            /* // ----- LLAMADA REAL DE FETCH (descomenta esto) -----
            const response = await fetch(GQL_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: query })
            });

            if (!response.ok) {
                throw new Error(`Error de red: ${response.statusText}`);
            }

            const jsonResponse = await response.json();

            if (jsonResponse.errors) {
                throw new Error(`Error de GraphQL: ${jsonResponse.errors[0].message}`);
            }

            const data = jsonResponse.data;
            // ---------------------------------------------------
            */
            
            // 4. Mostrar los resultados
            displayCatResults(data, selectedFields);

        } catch (error) {
            console.error(error);
            displayCatError(error.message);
        }
    });

    /**
     * Construye una consulta de GraphQL dinámicamente basada en los campos seleccionados.
     * Esta función asume que tu backend GraphQL tiene un schema que acepta un ID
     * y devuelve los campos correspondientes.
     */
    function buildCatQuery(id, fields) {
        // Separa los campos del nivel superior (image) de los campos anidados (breed)
        const topLevelFields = [];
        const breedFields = [];

        fields.forEach(field => {
            if (['width', 'height', 'url'].includes(field)) {
                topLevelFields.push(field);
            } else if (field === 'weight_imperial') {
                breedFields.push('weight { imperial }');
            } else if (field === 'weight_metric') {
                breedFields.push('weight { metric }');
            } else if (field === 'breed_id') {
                breedFields.push('id'); // Asumiendo que 'breed_id' se refiere a 'breeds.id'
            } else {
                breedFields.push(field);
            }
        });

        // Construye las partes de la consulta
        const topLevelQuery = topLevelFields.join(' ');
        const breedQuery = breedFields.length > 0 ? `breeds { ${breedFields.join(' ')} }` : '';
        
        // Devuelve la consulta completa
        // Ajusta "image" y "breeds" para que coincidan con tu Schema de GraphQL
        return `
            query GetCatByID {
                image(id: "${id}") {
                    id
                    ${topLevelQuery}
                    ${breedQuery}
                }
            }
        `;
    }

    /**
     * Muestra los resultados del gato en el DOM.
     */
    function displayCatResults(data, requestedFields) {
        catResults.innerHTML = ''; // Limpiar resultados anteriores
        
        const imageData = data.image;
        if (!imageData) {
            displayCatError("No se encontró ningún gato con ese ID.");
            return;
        }

        const breedData = (imageData.breeds && imageData.breeds.length > 0) ? imageData.breeds[0] : {};

        // Mapea los datos recibidos a un objeto plano para fácil acceso
        const flatData = {
            ...imageData,
            ...breedData,
            breed_id: breedData.id,
            weight_imperial: breedData.weight ? breedData.weight.imperial : 'N/A',
            weight_metric: breedData.weight ? breedData.weight.metric : 'N/A',
        };

        // Itera SOLO sobre los campos que el usuario pidió
        requestedFields.forEach(field => {
            const value = flatData[field] || 'N/A';
            const label = field.replace('_', ' '); // 'weight_imperial' -> 'weight imperial'

            const item = document.createElement('div');
            item.className = 'result-item';
            item.innerHTML = `
                <strong>${label}</strong>
                <span>${value}</span>
            `;
            catResults.appendChild(item);
        });
    }

    function displayCatError(message) {
        catResults.innerHTML = `<p class="message">${message}</p>`;
    }

    // --- LÓGICA DEL BUSCADOR DE ESTUDIANTES ---
    const studentForm = document.getElementById('student-form');
    const studentResults = document.getElementById('student-results');

    studentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const searchTerm = document.getElementById('student-search').value;
        const selectedFields = getSelectedCheckboxes('student_field');

        if (!searchTerm) {
            displayStudentError("Por favor, ingresa un ID o nombre.");
            return;
        }
        if (selectedFields.length === 0) {
            displayStudentError("Por favor, selecciona al menos un campo a mostrar.");
            return;
        }
        
        // Aquí harías tu llamada a GraphQL para buscar estudiantes
        // const query = `query { searchStudents(term: "${searchTerm}") { ${selectedFields.join(' ')} } }`;
        // const data = await fetch(GQL_ENDPOINT, ...);

        try {
            // Usamos datos simulados por ahora
            const data = await mockFetchStudentData(searchTerm, selectedFields);
            displayStudentResults(data.students, selectedFields);
        } catch (error) {
            displayStudentError(error.message);
        }
    });

    /**
     * Muestra los resultados de los estudiantes en una tabla.
     */
    function displayStudentResults(students, fields) {
        studentResults.innerHTML = ''; // Limpiar
        
        if (!students || students.length === 0) {
            displayStudentError("No se encontraron resultados. Por favor, intente con otro término de búsqueda.");
            return;
        }

        const table = document.createElement('table');
        table.className = 'student-table';

        // Crear Encabezado (thead) dinámicamente
        const thead = document.createElement('thead');
        let headerRow = '<tr>';
        fields.forEach(field => {
            headerRow += `<th>${field}</th>`;
        });
        headerRow += '</tr>';
        thead.innerHTML = headerRow;
        table.appendChild(thead);

        // Crear Cuerpo (tbody)
        const tbody = document.createElement('tbody');
        students.forEach(student => {
            let row = '<tr>';
            fields.forEach(field => {
                row += `<td>${student[field] || 'N/A'}</td>`;
            });
            row += '</tr>';
            tbody.innerHTML += row;
        });
        table.appendChild(tbody);

        studentResults.appendChild(table);
    }

    function displayStudentError(message) {
        studentResults.innerHTML = `<p class="message">${message}</p>`;
    }


    // --- Funciones Comunes y de Simulación ---

    /**
     * Obtiene los 'value' de todos los checkboxes seleccionados con un 'name' específico.
     */
    function getSelectedCheckboxes(name) {
        return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`))
                    .map(cb => cb.value);
    }

    /**
     * SIMULACIÓN de una llamada a la API de gatos.
     * Devuelve una promesa con datos falsos.
     */
    function mockFetchCatData(id, fields) {
        console.log("Simulando fetch para Gato ID:", id, "con campos:", fields);
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({
                    "image": {
                        "id": id,
                        "width": 1204,
                        "height": 1445,
                        "url": "https://cdn2.thecatapi.com/images/0XYvRd7oD.jpg",
                        "breeds": [{
                            "weight": { "imperial": "7 - 10", "metric": "3 - 5" },
                            "id": "abys",
                            "name": "Abyssinian",
                            "temperament": "Active, Energetic, Independent, Intelligent, Gentle",
                            "origin": "Egypt",
                            "country_code": "EG",
                            "life_span": "14 - 15",
                            "wikipedia_url": "https://en.wikipedia.org/wiki/Abyssinian_(cat)"
                        }]
                    }
                });
            }, 500);
        });
    }

    /**
     * SIMULACIÓN de una llamada a la API de estudiantes.
     */
    function mockFetchStudentData(term, fields) {
        console.log("Simulando fetch para Estudiante:", term, "con campos:", fields);
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({
                    "students": [
                        { "id": "STU12345", "nombre": "John Doe", "carrera": "Ingeniería de Software", "semestre": 8, "promedio": 4.5 },
                        { "id": "STU67890", "nombre": "Jane Smith", "carrera": "Diseño Gráfico", "semestre": 6, "promedio": 4.2 }
                    ]
                });
            }, 500);
        });
    }
});