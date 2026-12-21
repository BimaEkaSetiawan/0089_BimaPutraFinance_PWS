const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Petani = sequelize.define(
    'Petani',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      alamat: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      no_hp: {
        type: DataTypes.STRING(15),
        allowNull: true,
      },
      catatan: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'petani',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  return Petani;
};
