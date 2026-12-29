import { Articles } from '../collections/Articles'
import { ArticleCategories } from '../collections/ArticleCategories'
import { EventTypes } from '../collections/EventTypes'
import { ExamPrepPages } from '../collections/ExamPrepPages'
import { AboutCertifications } from '../collections/AboutCertifications'
import { Founders } from '../collections/Founders'
import { ContactMessages } from '../collections/ContactMessages'
import { InquiryReplies } from '../collections/InquiryReplies'
import { CourseRegistrations } from '../collections/CourseRegistrations'
import { EventRegistrations } from '../collections/EventRegistrations'
import { Events } from '../collections/Events'
import { GalleryItems } from '../collections/GalleryItems'
import { ImpactStats } from '../collections/ImpactStats'
import { Media } from '../collections/Media'
import { ResourcePersons } from '../collections/ResourcePersons'
import { Scientists } from '../collections/Scientists'
import { Services } from '../collections/Services'
import { Testimonials } from '../collections/Testimonials'
import { Users } from '../collections/Users'
import { Notices } from '../collections/Notices'
import { SitePopups } from '../collections/SitePopups'
import { PartnersLogo } from '../collections/PartnersLogo'
import { SiteVisitors } from '../collections/SiteVisitors'
import { ProgrammeCategories } from '../collections/ProgrammeCategories'
import { Programmes } from '../collections/Programmes'

/** Collections registered in logical admin-nav order. */
export const collections = [
  // Content
  Articles,
  ArticleCategories,
  AboutCertifications,
  Founders,
  Services,
  GalleryItems,
  Testimonials,
  Scientists,
  ResourcePersons,
  ImpactStats,
  ExamPrepPages,
  Notices,
  SitePopups,
  PartnersLogo,
  // Events & Programmes
  Events,
  EventTypes,
  ProgrammeCategories,
  Programmes,
  EventRegistrations,
  CourseRegistrations,
  // Inbox
  ContactMessages,
  InquiryReplies,
  // System
  Users,
  SiteVisitors,
  Media,
]
