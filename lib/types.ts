export interface TicketTierSummary {
  id?: string;
  name?: string;
  price?: number;
  available_quota?: number | null;
}

export type EventLifecycleStatus = 'upcoming' | 'completed';

export interface EventItem {
  id: string;
  title: string;
  slug?: string | null;
  creator?: string | null;
  director?: string | null;
  status?: EventLifecycleStatus | null;
  date?: string | null;
  end_date?: string | null;
  location?: string | null;
  gmaps_url?: string | null;
  description?: string | null;
  is_audio_enabled?: boolean | null;
  audio_url?: string | null;
  youtube_url?: string | null;
  spotify_url?: string | null;
  created_at?: string;
  ticket_tiers?: TicketTierSummary[] | null;
}

export interface GuestItem {
  id: string;
  name: string;
  slug: string;
  category?: string | null;
  gender?: string | null;
  whatsapp?: string | null;
  ai_message?: string | null;
  invitation_method?: string | null;
  status?: string | null;
  created_at?: string;
}

export interface InvitationItem {
  id: string;
  guest_id: string;
  event_id: string;
  rsvp_status?: 'pending' | 'attending' | 'declined' | string | null;
  checked_in?: boolean | null;
  checked_in_at?: string | null;
  created_at?: string;
  updated_at?: string;
  signed_qr_token?: string;
  guests?: GuestItem | null;
  events?: EventItem | null;
}

export interface MemberItem {
  id: string;
  name: string;
  generation?: number | null;
  position?: string | null;
  photo_url?: string | null;
  bio?: string | null;
  created_at?: string;
}

export interface CastMember {
  id: string;
  name: string;
  generation?: number | null;
  position?: string | null;
  photoUrl: string;
}

export interface CastDisplayItem {
  id: string;
  name: string;
  generation?: number | null;
  role: string;
  photoUrl: string;
}

export interface TicketTierItem {
  id: string;
  event_id: string;
  name: string;
  description?: string | null;
  price: number;
  quota: number;
  available_quota: number;
  max_per_order: number;
  sales_start?: string | null;
  sales_end?: string | null;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
}

export interface TicketItem {
  id: string;
  order_id: string;
  ticket_tier_id: string;
  ticket_code: string;
  qr_code_hash: string;
  attendee_name: string;
  is_checked_in: boolean;
  checked_in_at?: string | null;
  created_at?: string;
  signed_qr_token?: string;
  ticket_tiers?: {
    id?: string;
    name: string;
    price?: number;
  } | null;
}

export interface OrderItem {
  id: string;
  order_number: string;
  event_id: string;
  buyer_name: string;
  buyer_email?: string | null;
  buyer_phone: string;
  total_amount: number;
  payment_method?: string;
  payment_status: 'pending' | 'paid' | 'expired' | 'rejected' | string;
  payment_proof_url?: string | null;
  expires_at: string;
  paid_at?: string | null;
  rejected_reason?: string | null;
  created_at: string;
  events?: {
    id?: string;
    title: string;
    date?: string | null;
    location?: string | null;
  } | null;
  tickets?: TicketItem[];
}

export interface MerchandiseVariant {
  label?: string;
  name?: string;
  options?: string[];
  optionImages?: Record<string, string>;
}

export interface MerchandiseItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  stock: number;
  category: string;
  image_url?: string | null;
  image_urls?: string[] | null;
  variants?: Array<string | MerchandiseVariant> | null;
  event_id?: string | null;
  is_active?: boolean;
  is_featured?: boolean;
  sort_order?: number;
  created_at?: string;
  events?: {
    id: string;
    title: string;
  } | null;
}

export interface StorageFileItem {
  name: string;
  id?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
}

export interface SponsorItem {
  name: string;
  displayName: string;
  url: string;
}

export interface GalleryItem {
  eventTitle: string;
  eventDate: string;
  images: string[];
}
