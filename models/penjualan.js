const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Penjualan = sequelize.define(
    'Penjualan',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      pelanggan_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      produk_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      tanggal: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      jumlah: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      harga: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
      },
      total: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
      },
      status_bayar: {
        type: DataTypes.STRING(20),
        allowNull: false,
        validate: {
          isIn: [['LUNAS', 'BELUM_LUNAS']],
        },
      },
      foto_nota: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
    },
    {
      tableName: 'penjualan',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  return Penjualan;
};
