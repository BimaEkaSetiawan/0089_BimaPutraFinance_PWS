const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Pelanggan = sequelize.define(
    'Pelanggan',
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
      lokasi: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      kontak: {
        type: DataTypes.STRING(15),
        allowNull: true,
      },
      jenis: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
    },
    {
      tableName: 'pelanggan',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  return Pelanggan;
};
