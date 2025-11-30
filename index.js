const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Variables para almacenar datos de sensores
let datosSensores = {
  proximidad: {
    distancia: 1.8,
    velocidad: 0.8,
    timestamp: Date.now()
  },
  aire: {
    pm25: 12,
    pm10: 18,
    co2: 420,
    temperatura: 22,
    humedad: 65,
    timestamp: Date.now()
  }
};

// Intentar conectar con puerto serial (si tienes Arduino conectado)
let puertoSerial = null;

try {
  const { SerialPort } = require('serialport');
  const { ReadlineParser } = require('@serialport/parser-readline');
  
  // Cambia 'COM3' por tu puerto (Windows: COM3, COM4, etc. | Linux/Mac: /dev/ttyUSB0, /dev/ttyACM0)
  const PUERTO = 'COM3';
  
  puertoSerial = new SerialPort({
    path: PUERTO,
    baudRate: 9600
  });

  const parser = puertoSerial.pipe(new ReadlineParser({ delimiter: '\n' }));

  puertoSerial.on('open', () => {
    console.log('✅ Puerto serial conectado:', PUERTO);
  });

  parser.on('data', (data) => {
    try {
      const datosJson = JSON.parse(data);
      console.log('📡 Datos recibidos del Arduino:', datosJson);
      
      // Actualizar datos según el tipo
      if (datosJson.tipo === 'proximidad') {
        datosSensores.proximidad = {
          distancia: parseFloat(datosJson.distancia),
          velocidad: parseFloat(datosJson.velocidad),
          timestamp: Date.now()
        };
      } else if (datosJson.tipo === 'aire') {
        datosSensores.aire = {
          pm25: parseFloat(datosJson.pm25),
          pm10: parseFloat(datosJson.pm10),
          co2: parseInt(datosJson.co2),
          temperatura: parseFloat(datosJson.temperatura),
          humedad: parseInt(datosJson.humedad),
          timestamp: Date.now()
        };
      }
      
      // Emitir a todos los clientes conectados
      io.emit('datosSensor', datosJson);
    } catch (error) {
      console.error('Error al parsear datos del Arduino:', error);
    }
  });

  puertoSerial.on('error', (err) => {
    console.error('❌ Error en puerto serial:', err.message);
    puertoSerial = null;
  });

} catch (error) {
  console.log('⚠️  Puerto serial no disponible. Usando modo simulación.');}