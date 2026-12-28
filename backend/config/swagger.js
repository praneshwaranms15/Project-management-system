const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Employee Work Management System API',
      version: '1.0.0',
      description: 'Production-ready REST API for Employee Work Management with Attendance, Tasks, Leaves, and more.',
      contact: { name: 'API Support', email: 'support@company.com' },
    },
    servers: [
      { url: 'http://localhost:5000/api', description: 'Development server' },
      { url: '/api', description: 'Production server' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./routes/*.js', './swagger/*.js', './controllers/*.js'],
};

module.exports = swaggerJsdoc(options);
