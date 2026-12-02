import React from 'react';
import styles from './Home.module.css';

const features = [
  { number: '01', title: 'Student records', text: 'Keep profiles, sections, enrollment, and course details together.' },
  { number: '02', title: 'Daily attendance', text: 'Mark attendance by date and follow each teacher’s assigned sections.' },
  { number: '03', title: 'Results and grades', text: 'Enter course scores and give students a clear view of their results.' },
];

const roleCards = [
  { title: 'For administrators', text: 'Manage student and teacher records, sections, and school-wide activity.' },
  { title: 'For teachers', text: 'Take attendance and enter results for students in assigned sections.' },
  { title: 'For students', text: 'View your profile, courses, attendance, and grades in one place.' },
];

function Home({ onSignIn }) {
  return (
    <main className={styles.home}>
      <header className={styles.topbar}>
        <a className={styles.brand} href="#top" aria-label="Student Management home">
          <span className={styles.brandMark}>S</span>
          <span>Student Management</span>
        </a>
        <nav className={styles.topNav} aria-label="Home navigation">
          <a href="#overview">Overview</a>
          <a href="#roles">Who it’s for</a>
          <button type="button" onClick={onSignIn}>Sign in</button>
        </nav>
      </header>

      <section className={styles.hero} id="top">
        <div className={styles.heroCopy}>
          <span className={styles.kicker}><span /> A simpler school day starts here</span>
          <h1>Every student’s journey, <em>in one clear view.</em></h1>
          <p>Bring student profiles, sections, attendance, courses, and results together in a portal designed for the whole school community.</p>
          <div className={styles.heroActions}>
            <button type="button" onClick={onSignIn}>Sign in to the portal <span aria-hidden="true">→</span></button>
            <a href="#overview">Explore the overview</a>
          </div>
          <div className={styles.heroNote}><span className={styles.avatarStack}><i>A</i><i>T</i><i>S</i></span><span>One portal for administrators, teachers, and students</span></div>
        </div>

        <div className={styles.heroVisual} aria-label="Portal feature preview">
          <div className={styles.visualGlow} />
          <div className={styles.previewCard}>
            <div className={styles.previewTop}>
              <div><span className={styles.previewEyebrow}>SCHOOL OVERVIEW</span><strong>A connected school day</strong></div>
              <span className={styles.previewIcon}>✦</span>
            </div>
            <div className={styles.previewRows}>
              <div className={styles.previewRow}><span className={`${styles.rowIcon} ${styles.blue}`}>◉</span><span><strong>Student records</strong><small>Profiles and sections</small></span><b>›</b></div>
              <div className={styles.previewRow}><span className={`${styles.rowIcon} ${styles.mint}`}>✓</span><span><strong>Daily attendance</strong><small>Clear section rosters</small></span><b>›</b></div>
              <div className={styles.previewRow}><span className={`${styles.rowIcon} ${styles.gold}`}>☆</span><span><strong>Courses and results</strong><small>Progress in one place</small></span><b>›</b></div>
            </div>
            <div className={styles.previewFooter}><span className={styles.liveDot} /> Your school workspace, at a glance</div>
          </div>
          <div className={styles.floatBadge}><span>3</span><div><strong>Connected roles</strong><small>One shared experience</small></div></div>
        </div>
      </section>

      <section className={styles.overview} id="overview">
        <div className={styles.sectionHeading}>
          <span className={styles.kicker}>A clear overview</span>
          <h2>Everything important,<br /><em>right where you need it.</em></h2>
          <p>Spend less time searching through separate records and more time supporting students.</p>
        </div>
        <div className={styles.featureGrid}>
          {features.map((feature) => (
            <article className={styles.featureCard} key={feature.number}>
              <span className={styles.featureNumber}>{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
              <span className={styles.featureArrow} aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.roles} id="roles">
        <div className={styles.rolesHeading}>
          <div><span className={styles.kicker}>Made for your school</span><h2>One portal.<br /><em>Three perspectives.</em></h2></div>
          <p>Each account opens the tools and information that fit its role.</p>
        </div>
        <div className={styles.roleGrid}>
          {roleCards.map((role, index) => (
            <article className={styles.roleCard} key={role.title}>
              <span className={styles.roleGlyph}>{['A', 'T', 'S'][index]}</span>
              <h3>{role.title}</h3>
              <p>{role.text}</p>
              <button type="button" onClick={onSignIn}>Continue <span aria-hidden="true">→</span></button>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.cta}>
        <div><span className={styles.kicker}>Ready when you are</span><h2>Step into your school portal.</h2><p>Choose your role and continue to your workspace.</p></div>
        <button type="button" onClick={onSignIn}>Go to sign in <span aria-hidden="true">→</span></button>
      </section>

      <footer className={styles.footer}><span>Student Management System</span><span>School community · One connected place</span></footer>
    </main>
  );
}

export default Home;
