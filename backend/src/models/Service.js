import mongoose from 'mongoose';

export const SERVICE_ENVIRONMENTS = ['prod', 'staging', 'dev'];
export const SERVICE_STATUSES = ['healthy', 'degraded', 'down'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      unique: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    owner: {
      type: String,
      required: [true, 'Service owner or team is required'],
      trim: true,
    },
    environment: {
      type: String,
      enum: {
        values: SERVICE_ENVIRONMENTS,
        message: 'Environment must be prod, staging, or dev',
      },
      default: 'prod',
    },
    status: {
      type: String,
      enum: {
        values: SERVICE_STATUSES,
        message: 'Status must be healthy, degraded, or down',
      },
      default: 'healthy',
    },
    repoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    dependsOn: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const Service = mongoose.model('Service', serviceSchema);
