import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    profile: {
      patientName: String,
      disease: String,
      location: String,
      lastIntent: String
    },
    messages: {
      type: [messageSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

const MongooseModel = mongoose.models?.Conversation || mongoose.model("Conversation", conversationSchema);

const inMemoryStore = new Map();

class Conversation {
  constructor({ sessionId, profile = {}, messages = [] } = {}) {
    this.sessionId = sessionId;
    this.profile = profile;
    this.messages = messages || [];
    this._mongooseDoc = null;
  }

  toObject() {
    return {
      sessionId: this.sessionId,
      profile: this.profile,
      messages: this.messages
    };
  }

  lean() {
    return Promise.resolve(this.toObject());
  }

  static async findOne(query) {
    const sessionId = query?.sessionId;
    if (!sessionId) return null;

    // Try mongoose if connected
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await MongooseModel.findOne({ sessionId }).exec();
        if (!doc) return null;
        const inst = new Conversation({ sessionId: doc.sessionId, profile: doc.profile, messages: doc.messages });
        inst._mongooseDoc = doc;
        return inst;
      } catch (error) {
        console.warn("Conversation.findOne mongoose error:", error.message);
      }
    }

    // Fallback to in-memory
    const stored = inMemoryStore.get(sessionId) || null;
    if (!stored) return null;
    return new Conversation(stored);
  }

  async save() {
    if (!this.sessionId) throw new Error("sessionId required to save Conversation");

    if (this._mongooseDoc || (mongoose.connection && mongoose.connection.readyState === 1)) {
      try {
        if (this._mongooseDoc) {
          this._mongooseDoc.profile = this.profile;
          this._mongooseDoc.messages = this.messages;
          await this._mongooseDoc.save();
          return this;
        }
        const doc = new MongooseModel({ sessionId: this.sessionId, profile: this.profile, messages: this.messages });
        await doc.save();
        this._mongooseDoc = doc;
        return this;
      } catch (error) {
        console.warn("Conversation.save mongoose error:", error.message);
        // fallback to in-memory
      }
    }

    inMemoryStore.set(this.sessionId, { sessionId: this.sessionId, profile: this.profile, messages: this.messages });
    return this;
  }
}

export { Conversation };
