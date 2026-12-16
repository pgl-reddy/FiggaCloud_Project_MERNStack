import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['P1', 'P2', 'P3'];
export const INCIDENT_STATUSES = ['open', 'investigating', 'resolved'];

const incidentSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Target serviceId is required'],
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Incident title must be at least 3 characters'],
      maxlength: [140, 'Incident title cannot exceed 140 characters'],
    },
    severity: {
      type: String,
      enum: {
        values: INCIDENT_SEVERITIES,
        message: 'Severity must be P1, P2, or P3',
      },
      default: 'P2',
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be open, investigating, or resolved',
      },
      default: 'open',
    },
    summary: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Summary cannot exceed 1000 characters'],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const Incident = mongoose.model('Incident', incidentSchema);
