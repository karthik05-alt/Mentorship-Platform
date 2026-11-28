# Career Compass

Project Overview

Build a production-quality frontend web application called CareerBridge, a modern student mentorship and career guidance platform inspired by the Global Mentorship Initiative (GMI).

This is a Frontend Only project.

Use React + Vite + TypeScript + Tailwind CSS + shadcn/ui.

Use mock data everywhere. Do not build any backend.

The code should be modular so Spring Boot APIs can be connected later.

Design Constraints (Important)

Theme

Professional SaaS dashboard.

White/light background.

Do not use a blue-dominated theme.

Primary accent: Emerald Green.

Secondary accent: Charcoal.

Neutral gray cards.

Minimal gradients.

Premium glass-like cards where appropriate.

UI Style

Clean spacing

Rounded cards

Soft shadows

Modern typography

Lucide icons

Smooth hover animations

Fully responsive

Avoid:

Cartoon illustrations

Overly colorful UI

Gaming-style dashboard

Clutter

The interface should look similar to Notion + Linear + Stripe Dashboard.

User Roles

Create separate UI flows for:

Student

Mentor

Admin

Use demo login.

Landing Page

Create a premium landing page.

Sections:

Navbar

Hero

Features

How It Works

Statistics

Footer

Hero:

Connect. Learn. Grow. Build Your Career.

Buttons:

Get Started

Explore Mentors

Authentication

Create:

Student Login

Mentor Login

Admin Login

Student Registration

Mentor Registration

Validation should work using local state.

Student Dashboard

Create a professional dashboard.

Sidebar:

Dashboard

My Profile

Mentor Recommendations

My Mentor

Mentorship Journey

Sessions

Live Mock Interview

Messages

Resources

Feedback

Settings

Top Bar:

Search

Notifications

Profile

Dashboard cards:

Mentorship Progress

Upcoming Sessions

Goals Completed

Mentor Match Score

Feature 1 – Intelligent Mentor Recommendation (Main Innovation)

This is one of the biggest features.

Create a dedicated page called:

Recommended Mentors

Display Top Recommended Mentors.

Each card contains:

Profile

Company

Domain

Experience

Skills

Availability

Match Percentage

Example:

Mentor A — 92%

Mentor B — 87%

Mentor C — 81%

Filters

Domain

Skills

Experience

Availability

Why this mentor is recommended

Visually show Weighted Score breakdown.

Factor

Weight

Career Domain

30%

Skills

25%

Career Goal

20%

Experience

15%

Availability

10%

Use progress bars.

Do not calculate the algorithm.

Use mock percentages.

Feature 2 – Live Mock Interview (Main Innovation)

Build the complete frontend UI.

Mock Interview Dashboard

Show:

Upcoming Interviews

Previous Interviews

Performance

Button:

Book Interview

Book Interview

Fields:

Mentor

Interview Type

Date

Time

Duration

Job Role

Types:

Technical

HR

Behavioral

Mixed

Waiting Room

Show:

Camera Preview

Microphone Status

Mentor Info

Scheduled Time

Join Interview Button

Live Interview Room

Design a realistic interview interface.

Layout:

Large mentor video

Small self-preview

Timer

Camera toggle

Mic toggle

Screen Share

Chat

End Interview

Important:

Do not implement WebRTC.

Create placeholders where WebRTC will later connect.

Interview Evaluation

After ending:

Show:

Overall Score

Technical Knowledge

Communication

Confidence

Problem Solving

Professionalism

Add:

Mentor Feedback

Suggestions

View Recording (Mock)

Mentorship Journey Tracker

Create a visual timeline.

Milestones:

Registration

Profile Completed

Mentor Assigned

First Session

Resume Reviewed

Career Goal Defined

Mock Interview Completed

Final Mentor Evaluation

Mentorship Completed

Certificate Generated

Status:

Completed

In Progress

Pending

Show:

Overall Progress %

Current Stage

Next Milestone

My Mentor Page

Display:

Mentor Profile

Skills

Company

Experience

Availability

Average Response Time

Buttons:

Schedule Session

Message Mentor

Request Mentor Change

Create Request Mentor Change modal.

Email Response Time Tracker

Create a communication dashboard.

Show:

Average Response Time

Fast

Moderate

Delayed

Rules:

Fast 48h

Include charts using mock data.

Messages

Professional chat UI.

Show:

Conversation list

Chat window

Attachments

Response time

Sessions

Show:

Upcoming

Completed

Cancelled

Each card:

Mentor

Topic

Date

Time

Join

Resources

Resource Library.

Categories:

Interview

Resume

LinkedIn

Coding

AI/ML

Career Development

Feedback

Students can:

Rate mentor

Rate session

Leave comments

Mentor Dashboard

Create a separate mentor interface.

Cards:

Active Students

Upcoming Sessions

Pending Requests

Average Response Time

Mentor actions:

View Student

Review Interview

Give Feedback

Admin Dashboard

Professional admin panel.

Cards:

Students

Mentors

Active Mentorships

Completed Programs

Pending Requests

Average Response Time

Include:

Analytics

Tables

Charts

Mentor Management

Mock Data

Generate realistic mock data.

Include:

10 Students

10 Mentors

Sessions

Messages

Interview History

Recommendations

Journey Progress

Feedback

Store mock data separately.

Code Structure

Use a scalable React architecture.

src/

components/

layouts/

pages/student/

pages/mentor/

pages/admin/

data/

services/

hooks/

utils/

Create placeholder service files for future Spring Boot API integration.

Final Requirement

The application should feel like a real startup product.

Prioritize these pages first:

Student Dashboard

Intelligent Mentor Recommendation

Live Mock Interview

Mentorship Journey

My Mentor

Mentor Dashboard

Admin Dashboard

Every button should perform a realistic frontend interaction (navigation, modal, toast, or state change) instead of being a dead placeholder.

Generate the project in React + Vite + TypeScript + Tailwind CSS + shadcn/ui. Keep the code production-ready, component-based, and immediately runnable in VS Code using npm install and npm run dev. Do not leave unfinished placeholder pages.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b65a0d2b-97a5-4da8-bf75-3c56cbf2d186).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
