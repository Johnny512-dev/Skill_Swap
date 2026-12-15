# SkillSwap — Microsoft SQL Server Database Design & Relationship Documentation

Database Name: **`SkillSwapDB`**  
Target RDBMS: **Microsoft SQL Server 2019 / 2022 (Developer or Express Edition)**  
Scripts Location: [`server/database/`](../server/database/)

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    Users ||--o{ TutorOfferings : "offers (TutorID)"
    Subjects ||--o{ TutorOfferings : "categorizes (SubjectID)"
    Users ||--o{ Availability : "schedules (TutorID)"
    Users ||--o{ Bookings : "requests as learner (LearnerID)"
    Users ||--o{ Bookings : "teaches as tutor (TutorID)"
    Subjects ||--o{ Bookings : "subject of (SubjectID)"
    Bookings ||--o| Reviews : "receives (BookingID)"
    Users ||--o{ Reviews : "writes (LearnerID)"
    Users ||--o{ Reviews : "receives (TutorID)"
    Users ||--o{ Notifications : "receives (UserID)"

    Users {
        INT UserID PK
        NVARCHAR FullName
        NVARCHAR Email UK
        NVARCHAR RegistrationNumber UK
        NVARCHAR PasswordHash
        NVARCHAR Role
        NVARCHAR Bio
        NVARCHAR Department
        NVARCHAR ProfileImage
        NVARCHAR AccountStatus
        DATETIME2 CreatedAt
        DATETIME2 UpdatedAt
    }

    Subjects {
        INT SubjectID PK
        NVARCHAR SubjectName UK
        NVARCHAR Description
        DATETIME2 CreatedAt
    }

    TutorOfferings {
        INT OfferingID PK
        INT TutorID FK
        INT SubjectID FK
        NVARCHAR Qualifications
        NVARCHAR Experience
        NVARCHAR Description
        NVARCHAR TeachingPreferences
        DATETIME2 CreatedAt
        DATETIME2 UpdatedAt
    }

    Availability {
        INT AvailabilityID PK
        INT TutorID FK
        TINYINT DayOfWeek
        TIME StartTime
        TIME EndTime
        DATETIME2 CreatedAt
    }

    Bookings {
        INT BookingID PK
        INT LearnerID FK
        INT TutorID FK
        INT SubjectID FK
        DATE BookingDate
        TIME StartTime
        TIME EndTime
        NVARCHAR Message
        NVARCHAR Status
        DATETIME2 CreatedAt
        DATETIME2 UpdatedAt
    }

    Reviews {
        INT ReviewID PK
        INT BookingID FK
        INT LearnerID FK
        INT TutorID FK
        INT Rating
        NVARCHAR Comment
        DATETIME2 CreatedAt
    }

    Notifications {
        INT NotificationID PK
        INT UserID FK
        NVARCHAR Title
        NVARCHAR Message
        BIT IsRead
        DATETIME2 CreatedAt
    }
```

---

## 2. Tables, Constraints, and Normalization

All tables are normalized to **Third Normal Form (3NF)**:
- User identity and profile attributes reside once in `dbo.Users` (students can act as both tutors and learners without duplicating accounts).
- Academic subjects are normalized in `dbo.Subjects`.
- Tutor capabilities are stored in the associative entity `dbo.TutorOfferings` (`UNIQUE (TutorID, SubjectID)` prevents duplicate subject offerings by the same tutor).
- Weekly schedules live in `dbo.Availability` (`DayOfWeek BETWEEN 0 AND 6`, `StartTime < EndTime`).
- Tutoring sessions live in `dbo.Bookings` (`LearnerID <> TutorID`, `StartTime < EndTime`, `Status IN ('Pending', 'Accepted', 'Rejected', 'Cancelled', 'Completed')`).
- Post-session feedback resides in `dbo.Reviews` (`BookingID` is `UNIQUE`, `Rating BETWEEN 1 AND 5`, plus trigger `dbo.TR_Reviews_ValidateCompletedBooking` verifying that reviews are only created for `Completed` bookings by the assigned learner for the assigned tutor).
- System alerts are stored in `dbo.Notifications`.

### Referential Integrity & Delete Behavior
All foreign keys use **`ON DELETE NO ACTION`** deliberately so that deactivating accounts or attempting unsafe deletes never silently destroys historical bookings, academic records, or reviews. Account suspension uses soft deactivation (`AccountStatus = 'Inactive'`) rather than row deletion.

---

## 3. Indexes

- `IX_Users_Email` (unique + covering index on `Email`)
- `IX_Users_RegistrationNumber` (unique + covering index on `RegistrationNumber`)
- `IX_Users_Role_Status` (`Role`, `AccountStatus` including `FullName`, `Department`)
- `IX_TutorOfferings_TutorID` (`TutorID` including `SubjectID`, `Qualifications`, `Experience`)
- `IX_TutorOfferings_SubjectID` (`SubjectID` including `TutorID`)
- `IX_Availability_TutorID_DayOfWeek` (`TutorID`, `DayOfWeek` including `StartTime`, `EndTime`)
- `IX_Bookings_TutorID_Date_Status` (`TutorID`, `BookingDate`, `Status` including `LearnerID`, `SubjectID`, `StartTime`, `EndTime`)
- `IX_Bookings_LearnerID_Date_Status` (`LearnerID`, `BookingDate`, `Status` including `TutorID`, `SubjectID`, `StartTime`, `EndTime`)
- `IX_Bookings_SubjectID`, `IX_Bookings_BookingDate`, `IX_Bookings_Status`
- `IX_Reviews_TutorID`, `IX_Reviews_LearnerID`
- `IX_Notifications_UserID_IsRead`

---

## 4. Views (`views.sql`)

| View Name | Purpose |
|---|---|
| `dbo.vw_TutorProfiles` | Active student tutors joined with their `TutorOfferings` and `Subjects`. |
| `dbo.vw_TutorRatings` | Real-time `AverageRating` and `ReviewCount` aggregated per user from `dbo.Reviews`. |
| `dbo.vw_BookingDetails` | Denormalized read view joining `Bookings`, `Users` (learner & tutor), `Subjects`, and `Reviews`. |
| `dbo.vw_DashboardStatistics` | Single-row summary metrics for registered students, active tutors, subjects, bookings, and reviews. |

---

## 5. Stored Procedures & Transaction Management (`procedures.sql`)

| Procedure | Purpose & Concurrency Controls |
|---|---|
| `dbo.sp_RegisterStudent` | Validates inputs, checks duplicate `Email` and `RegistrationNumber` with `UPDLOCK, HOLDLOCK`, inserts student + welcome notification inside a `TRY...CATCH` transaction. |
| `dbo.sp_GetAvailableTutors` | Searches, filters (subject, weekday, min rating), sorts (`highest_rated`, `most_reviewed`, `recently_added`), and paginates tutors, returning 3 result sets (tutors, offerings, availability). |
| `dbo.sp_CreateBooking` | Prevents self-booking, validates active accounts, verifies future date/time, validates subject offering and tutor availability (using locale-independent weekday math), locks `Bookings` with `UPDLOCK, HOLDLOCK` to eliminate race conditions and overlapping bookings, inserts booking + tutor notification atomically. |
| `dbo.sp_AcceptBooking` | Atomically locks the pending booking, re-checks subject offering, availability window, and overlapping `Accepted` sessions for both tutor and learner before updating status to `Accepted` and notifying the learner. |
| `dbo.sp_CompleteBooking` | Validates tutor ownership and `Accepted` status, marks session `Completed`, and notifies the learner to submit a review. |
| `dbo.sp_GetStudentDashboard` | Returns student KPI counts, upcoming bookings, and recent notifications in 3 result sets. |
| `dbo.sp_GetAdminDashboard` | Returns platform statistics, booking status breakdown, top subjects, and recent platform activity feed. |
