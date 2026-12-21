require('dotenv').config();
const { Sequelize } = require('sequelize');
const configMap = require('./config');

const env = process.env.NODE_ENV || 'development';
const dbConfig = configMap[env] || configMap.development;

const sequelize = new Sequelize(dbConfig.url, {
  dialect: dbConfig.dialect,
  dialectModule: dbConfig.dialectModule,
  logging: dbConfig.logging,
  timezone: dbConfig.timezone,
  pool: dbConfig.pool,
  dialectOptions: dbConfig.dialectOptions,
  define: {
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
});

module.exports = sequelize;
