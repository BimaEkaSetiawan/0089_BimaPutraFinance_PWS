const { DataTypes } = require('sequelize');

/**
 * Model ChatMessage (Tabel Bonus PWS 5%-7%: chat_messages)
 * Menyimpan riwayat percakapan Owner dengan Asisten Keuangan Hybrid.
 */
module.exports = (sequelize) => {
  const ChatMessage = sequelize.define(
    'ChatMessage',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      sender: {
        type: DataTypes.STRING(15),
        allowNull: false,
        validate: {
          isIn: [['USER', 'BOT']],
        },
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      source: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: 'FALLBACK_DB',
        validate: {
          isIn: [['USER_INPUT', 'LLM', 'FALLBACK_DB']],
        },
      },
    },
    {
      tableName: 'chat_messages',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: false,
    }
  );

  return ChatMessage;
};
