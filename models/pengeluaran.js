const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Pengeluaran = sequelize.define(
    'Pengeluaran',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      tanggal: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      kategori: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
          isIn: [['ANGKUT', 'KEMASAN', 'UPAH', 'LAINNYA']],
        },
      },
      nominal: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
      },
      keterangan: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
    },
    {
      tableName: 'pengeluaran',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  return Pengeluaran;
};
