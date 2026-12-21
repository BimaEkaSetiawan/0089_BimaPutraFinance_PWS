const { DataTypes } = require('sequelize');

/**
 * Model Produk (Grade Kentang Granola: Super, Sedang, Kecil)
 * PENTING: Tidak memiliki kolom `stok` sesuai SRS & database/schema.sql.
 * Stok selalu dihitung dinamis: SUM(pembelian.jumlah) - SUM(penjualan.jumlah).
 */
module.exports = (sequelize) => {
  const Produk = sequelize.define(
    'Produk',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      satuan: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'kg',
      },
      harga_beli: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      harga_jual: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: 'produk',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  return Produk;
};
