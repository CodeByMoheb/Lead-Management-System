export type LeadStatus = 'Hot' | 'Warm' | 'Cold' | 'Not Reached' | 'Fake' | 'Sold';

export interface Lead {
  id: string;
  name: string;
  phone: string;
  businessType: string;
  status: LeadStatus;
  createdAt: { seconds: number; nanoseconds: number } | any;
  createdByUid: string;
  createdByEmail: string;
  updatedAt: { seconds: number; nanoseconds: number } | any;
  updatedByUid: string;
  updatedByEmail: string;
  sellAmount?: number;
  devicePrice?: number;
  targetAmount?: number;
  receivedAmount?: number;
}

export interface Remark {
  id: string;
  text: string;
  createdAt: { seconds: number; nanoseconds: number } | any;
  createdByUid: string;
  createdByEmail: string;
}

export interface UserSettings {
  monthlyTarget: number;
}

