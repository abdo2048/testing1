Technical Report

Revised January 2008 • NREL/TP-560-34302

Solar Position Algorithm for Solar Radiation Applications

Ibrahim Reda and Afshin Andreas

National Renewable Energy Laboratory 1617 Cole Boulevard Golden, Colorado 80401-3393

NREL is a U.S. Department of Energy Laboratory Operated by Midwest Research Institute • Battelle • Bechtel

Contract No. DE-AC36-99-GO10337

Revised January 2008 • NREL/TP-560-34302

Solar Position Algorithm for Solar Radiation Applications

Ibrahim Reda and Afshin Andreas

Prepared under Task No. WU1D5600

NREL National Renewable Energy Laboratory 1617 Cole Boulevard Golden, Colorado 80401-3393

NREL is a U.S. Department of Energy Laboratory Operated by Midwest Research Institute • Battelle • Bechtel

Contract No. DE-AC36-99-GO10337

Acknowledgment

We thank Bev Kay for all her support by manually typing all the data tables in the report into text files, which made it easy and timely to transport to the report text and all of our software code. We also thank Daryl Myers for all his technical expertise in solar radiation applications.

NOTICE

This report was prepared as an account of work sponsored by an agency of the United States government. Neither the United States government nor any agency thereof, nor any of their employees, makes any warranty, express or implied, or assumes any legal liability or responsibility for the accuracy, completeness, or usefulness of any information, apparatus, product, or process disclosed, or represents that its use would not infringe privately owned rights. Reference herein to any specific commercial product, process, or service by trade name, trademark, manufacturer, or otherwise does not necessarily constitute or imply its endorsement, recommendation, or favoring by the United States government or any agency thereof. The views and opinions of authors expressed herein do not necessarily state or reflect those of the United States government or any agency thereof.

Available electronically at http://www.osti.gov/bridge

Available for a processing fee to U.S. Department of Energy and its contractors, in paper, from:

U.S. Department of Energy Office of Scientific and Technical Information

P.O. Box 62 Oak Ridge, TN 37831-0062 phone: 865.576.8401 fax: 865.576.5728 email: reports@adonis.osti.gov

Available for sale to the public, in paper, from: U.S. Department of Commerce National Technical Information Service 5285 Port Royal Road Springfield, VA 22161 phone: 800.553.6847 fax: 703.605.6900 email: orders@ntis.fedworld.gov online ordering: http://www.ntis.gov/ordering.htm

Printed on paper containing at least 50% wastepaper, including 20% postconsumer waste

Table of Contents

Abstract................................................................................................v Introduction........................................................................................................1 Time Scale ........................................................................................................................2 Procedure ........................................................................................................................3 SPA Evaluation and Conclusion........................................................................12

List of Figures

Figure 1. Uncertainty of cosine the solar zenith angle resulting from  $ 0.01^{\circ} $ and  $ 0.0003^{\circ} $ uncertainty in the angle calculation. .....13 Figure 2. Difference between the Almanac and SPA for the ecliptic longitude & latitude, and the apparent right ascension & declination on the second day of each month at 0-TT for the years 1994, 1995, 1996, and 2004 .....14 Figure 3. Difference between the Almanac and SPA for the solar zenith and azimuth angles on the second day of each month at 0-TT for the years 1994, 1995, 1996, and 2004. .....15 References.....16

Appendix

Equation of Time ..... A-1 Sunrise, Sun Transit, and Sunset ..... A-1 Calculation of Calendar Date from Julian Day ..... A-6 Example ..... A-15 C source code for SPA ..... A-17

iii

List of Appendix Figures

Figure A2.1. Difference between the Almanac and SPA for the Ephemeris Transit on the second day of each month at 0-TT for the years 1994, 1995, 1996, and 2004. . . . . . . . A-5

List of Appendix Tables

Table A4.1. Examples for Testing any Program to Calculate the Julian Day . . . . . . . . . . A-7 Table A4.2. Earth Periodic Terms . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

iv

Abstract

There have been many published articles describing solar position algorithms for solar radiation applications. The best uncertainty achieved in most of these articles is greater than ±0.01° in calculating the solar zenith and azimuth angles. For some, the algorithm is valid for a limited number of years varying from 15 years to a hundred years. This report is a step by step procedure for implementing an algorithm to calculate the solar zenith and azimuth angles in the period from the year -2000 to 6000, with uncertainties of ±0.0003°. The algorithm is described by Jean Meeus [3]. This report is written in a step by step format to simplify the complicated steps described in the book, with a focus on the sun instead of the planets and stars in general. It also introduces some changes to accommodate for solar radiation applications. The changes include changing the direction of measuring azimuth angles to be measured from north and eastward instead of being measured from south and eastward, and the direction of measuring the observer’s geographical longitude to be measured as positive eastward from Greenwich meridian instead of negative. This report also includes the calculation of incidence angle for a surface that is tilted to any horizontal and vertical angle, as described by Iqbal [4].

V

1. Introduction

With the continuous technological advancements in solar radiation applications, there will always be a demand for smaller uncertainty in calculating the solar position. Many methods to calculate the solar position have been published in the solar radiation literature, nevertheless, their uncertainties have been greater than ± 0.01° in solar zenith and azimuth angle calculations, and some are only valid for a specific number of years[1]. For example, Michalsky’s calculations are limited to the period from 1950 to 2050 with uncertainty of greater than ± 0.01° [2], and the calculations of Blanco-Muriel et al.’s are limited to the period from 1999 to 2015 with uncertainty greater than > ± 0.01° [1].

An example emphasizing the importance of reducing the uncertainty of calculating the solar position to lower than ± 0.01°, is the calibration of pyranometers that measure the global solar irradiance. During the calibration, the responsivity of the pyranometer is calculated at zenith angles from 0° to 90° by dividing its output voltage by the reference global solar irradiance (G), which is a function of the cosine of the zenith angle (cos θ). Figure 1 shows the magnitude of errors that the 0.01° uncertainty in θ can contribute to the calculation of cos θ, and consequently G that is used to calculate the responsivity. Figure 1 shows that the uncertainty in cos θ exponentially increases as θ reaches 90° (e.g. at θ equal to 87°, the uncertainty in cos θ is 0.7%, which can result in an uncertainty of 0.35% in calculating G; because at such large zenith angles the normal incidence irradiance is approximately equal to half the value of G). From this arises the need to use a solar position algorithm with lower uncertainty for users that are interested in measuring the global solar irradiance with smaller uncertainties in the full zenith angle range from 0° to 90°.

In this report we describe a procedure for a Solar Position Algorithm (SPA) to calculate the solar zenith and azimuth angle with uncertainties equal to ±0.0003° in the period from the year -2000 to 6000. Figure 1 shows that the uncertainty of the reference global solar irradiance, resulting from ±0.0003° in calculating the solar zenith angle in the range from 0° to 90° is negligible. The procedure is adopted from The Astronomical Algorithms [3], which is based on the Variations Sèculaires des Orbites Planétaires Theory (VSOP87) that was developed by P. Bretagnon in 1982 then modified in 1987 by Bretagnon and Francou [3]. In this report, we summarize the complex algorithm elements scattered throughout the book to calculate the solar position, and introduce some modification to the algorithm to accommodate solar radiation applications. For example, in The Astronomical Algorithms [3], the azimuth angle is measured westward from south, but for solar radiation applications, it is measured eastward from north. Also, the observer’s geographical longitude is considered positive west, or negative east from Greenwich, while for solar radiation applications, it is considered negative west, or positive east from Greenwich.

We start this report by:

• Describing the time scales because of the importance of using the correct time in the SPA

• Providing a step by step procedure to calculate the solar position and the solar incidence angle for an arbitrary surface orientation using the methods described in An Introduction

1

to Solar Radiation [4]

• Evaluating the SPA against the Astronomical Almanac (AA) data for the years 1994, 1995, 1996, and 2004.

Because of the complexity of the algorithm we included some examples, in the Appendix, to give the users confidence in their step by step calculations. We also included in the Appendix an explanation of how to calculate the equation of time, sun transit (solar noon), sunrise, sunset, and how to change the Julian Day to a Calendar Date. We also included a C source code with header file, for all the calculations in this report (except for the Julian Day to Calendar Date conversion). The users can incorporate this module into their own code by including the header file, declaring the SPA structure, filling in the required input parameters into the structure, and then call the SPA calculation function. This function will calculate all the output values and fill in the SPA structure for the user.

The users should note that this report is used to calculate the solar position for solar radiation applications only, and that it is purely mathematical and not meant to teach astronomy or to describe the Earth rotation. For more description about the astronomical nomenclature that is used through out the report, the user is encouraged to review the definitions in the Astronomical Almanacs, or other astronomical reference.

2. Time Scale

The following are the internationally recognized time scales:

• The Universal Time (UT), or Greenwich civil time, is based on the Earth's rotation and counted from 0-hour at midnight; the unit is mean solar day [3]. UT is the time used to calculate the solar position in the described algorithm. It is sometimes referred to as UT1.

• The International Atomic Time (TAI) is the duration of the System International Second (SI-second) and based on a large number of atomic clocks [5].

• The Coordinated Universal Time (UTC) is the bases of most radio time signals and the legal time systems. It is kept to within 0.9 seconds of UT1 (UT) by introducing one second steps to its value (leap second); to date the steps are always positive.

• The Terrestrial Dynamical or Terrestrial Time (TDT or TT) is the time scale of ephemerides for observations from the Earth surface.

The following equations describe the relationship between the above time scales (in seconds):

 $$ TT=TAI+32.184\quad, $$ 

(1)

 $$ UT=TT-\Delta T\quad, $$ 

(2)

2

where  $ \Delta T $ is the difference between the Earth rotation time and the Terrestrial Time (TT). It is derived from observation only and reported yearly in the Astronomical Almanac [5].

 $$ UT=UT1=UTC+\Delta UT1, $$ 

(3)

where  $ \Delta UT1 $ is a fraction of a second, positive or negative value, that is added to the UTC to adjust for the Earth irregular rotational rate. It is derived from observation, but predicted values are transmitted in code in some time signals, e.g. weekly by the U.S. Naval Observatory (USNO) [6].

3. Procedure

3.1. Calculate the Julian and Julian Ephemeris Day, Century, and Millennium:

The Julian date starts on January 1, in the year - 4712 at 12:00:00 UT. The Julian Day (JD) is calculated using UT and the Julian Ephemeris Day (JDE) is calculated using TT. In the following steps, note that there is a 10-day gap between the Julian and Gregorian calendar where the Julian calendar ends on October 4, 1582 ( $ JD = 2299160 $), and after 10-days the Gregorian calendar starts on October 15, 1582.

3.1.1 Calculate the Julian Day (JD),

 $$ \begin{aligned}JD&=INT(365.25*(Y+4716))+INT(30.6001*(M+1))+\\&D+B-1524.5\end{aligned} $$ 

(4)

where,

- INT is the Integer of the calculated terms (e.g. 8.7 = 8, 8.2 = 8, and -8.7 = -8..etc.).

- Y is the year (e.g. 2001, 2002, ..etc.).

- M is the month of the year (e.g. 1 for January, ..etc.). Note that if M > 2, then Y and M are not changed, but if M = 1 or 2, then Y = Y-1 and M = M + 12.

- D is the day of the month with decimal time (e.g. for the second day of the month at 12:30:30 UT, D = 2.521180556).

- B is equal to 0, for the Julian calendar {i.e. by using B = 0 in Equation 4, JD < 2299160}, and equal to (2 - A + INT (A/4)) for the Gregorian calendar {i.e. by using B = 0 in Equation 4, JD> 2299160}, where A = INT(Y/100).

For users who wish to use their local time instead of UT, change the time zone to a fraction of a day (by dividing it by 24), then subtract the result from JD. Note that the fraction is subtracted from JD calculated before the test for  $ B<2299160 $ to maintain the Julian and Gregorian periods.

Table A4.1 shows examples to test any implemented program used to calculate the JD.

3

3.1.2. Calculate the Julian Ephemeris Day (JDE),

 $$ J D E = J D + \frac {\Delta T}{8 6 4 0 0}. $$ 

(5)

3.1.3. Calculate the Julian century (JC) and the Julian Ephemeris Century (JCE) for the 2000 standard epoch,

 $$ JC=\frac{JD-2451545}{36525}, $$ 

(6)

 $$ JCE=\frac{JDE-2451545}{36525} $$ 

(7)

3.1.4. Calculate the Julian Ephemeris Millennium (JME) for the 2000 standard epoch,

 $$ JME=\frac{JCE}{10}. $$ 

(8)

3.2. Calculate the Earth heliocentric longitude, latitude, and radius vector (L, B, and R):

"Heliocentric" means that the Earth position is calculated with respect to the center of the sun.

3.2.1. For each row of Table A4.2, calculate the term LOi (in radians),

 $$ L0_{i}=A_{i}*\cos(B_{i}+C_{i}*JME), $$ 

(9)

where,

- i is the ith row for the term L0 in Table A4.2.

- A_i, B_i, and C_i are the values in the i^{th} row and A, B, and C columns in Table A4.2, for the term L0 (in radians).

3.2.2. Calculate the term  $ L0 $ (in radians),

 $$ L0=\sum_{i=0}^{n}L0_{i}\quad, $$ 

(10)

where n is the number of rows for the term  $ L0 $ in Table A4.2.

3.2.3. Calculate the terms L1, L2, L3, L4, and L5 by using Equations 9 and 10 and changing the 0 to 1, 2, 3, 4, and 5, and by using their corresponding values in columns A, B, and C in Table A4.2 (in radians).

4

3.2.4. Calculate the Earth heliocentric longitude, L (in radians),

 $$ L = \frac {L 0 + L 1 * J M E + L 2 * J M E ^ {2} + L 3 * J M E ^ {3} + L 4 * J M E ^ {4} + L 5 * J M E ^ {5}}{1 0 ^ {8}} $$ 

(11)

3.2.5. Calculate L in degrees,

 $$ L(\mathrm{in~Degrees})=\frac{L(\mathrm{in~Radians})*180}{\pi}, $$ 

(12)

where π is approximately equal to 3.1415926535898.

3.2.6. Limit L to the range from 0° to 360°. That can be accomplished by dividing L by 360 and recording the decimal fraction of the division as F. If L is positive, then the limited L = 360 * F. If L is negative, then the limited L = 360 - 360 * F.

3.2.7. Calculate the Earth heliocentric latitude, B (in degrees), by using Table A4.2 and steps 3.2.1 through 3.2.5 and by replacing all the Ls by Bs in all equations. Note that there are no B2 through B5, consequently, replace them by zero in steps 3.2.3 and 3.2.4.

3.2.8. Calculate the Earth radius vector, R (in Astronomical Units, AU), by repeating step 3.2.7 and by replacing all Ls by Rs in all equations. Note that there is no R5, consequently, replace it by zero in steps 3.2.3 and 3.2.4.

3.3. Calculate the geocentric longitude and latitude (Θ and β):

"Geocentric" means that the sun position is calculated with respect to the Earth center.

3.3.1. Calculate the geocentric longitude, Θ (in degrees),

 $$ \Theta=L+180 $$ 

(13)

3.3.2. Limit  $ \Theta $ to the range from  $ 0^{\circ} $ to  $ 360^{\circ} $ as described in step 3.2.6.

3.3.3. Calculate the geocentric latitude,  $ \beta $ (in degrees),

 $$ \beta=-B $$ 

(14)

5

3.4. Calculate the nutation in longitude and obliquity ( $ \Delta\psi $ and  $ \Delta\varepsilon $):

3.4.1. Calculate the mean elongation of the moon from the sun, X0 (in degrees),

 $$ \begin{array}{l}X_{0}=297.85036+445267.111480*JCE-\\0.0019142*JCE^{2}+\frac{JCE^{3}}{189474}.\\ \end{array} $$ 

(15)

3.4.2. Calculate the mean anomaly of the sun (Earth), X1 (in degrees),

 $$ \begin{array}{c}X_{1}=357.52772+35999.050340*JCE-\\0.0001603*JCE^{2}-\frac{JCE^{3}}{300000}\end{array} $$ 

(16)

3.4.3. Calculate the mean anomaly of the moon,  $ X_{2} $ (in degrees),

 $$ \begin{array}{c}{{X_{2}=134.96298+477198.867398*JCE+}}\\ {{0.0086972*JCE^{2}+\displaystyle{\frac{JCE^{3}}{56250}}}}\end{array} $$ 

(17)

3.4.4. Calculate the moon's argument of latitude, X3 (in degrees),

 $$ \begin{array}{l}X_{3}=93.27191+483202.017538*JCE-\\0.0036825*JCE^{2}+\frac{JCE^{3}}{327270}.\\ \end{array} $$ 

(18)

3.4.5. Calculate the longitude of the ascending node of the moon's mean orbit on the ecliptic, measured from the mean equinox of the date,  $ X_{4} $ (in degrees),

 $$ \begin{array}{c}{{X_{4}=125.04452-1934.136261*JCE+}}\\ {{0.0020708*JCE^{2}+\displaystyle\frac{JCE^{3}}{450000}}}\end{array} $$ 

(19)

3.4.6. For each row in Table A4.3, calculate the terms  $ \Delta\psi_i $ and  $ \Delta\varepsilon_i $ (in 0.0001of arc seconds),

 $$ \Delta\psi_{i}=(a_{i}+b_{i}*JCE)*\sin(\sum_{j=0}^{4}X_{j}*Y_{i,j}), $$ 

(20)

6

 $$ \Delta\varepsilon_{i}=(c_{i}+d_{i}*JCE)*\cos(\sum_{j=0}^{4}X_{j}*Y_{i,j}), $$ 

(21)

where,

- a_i , b_i , c_i , and d_i are the values listed in the i^{th} row and columns a, b, c, and d in Table A4.3.

- X , is the jth X calculated by using Equations 15 through 19.

- Y is the value listed in ith row and jth Y column in Table A4.3.

3.4.7. Calculate the nutation in longitude,  $ \Delta\psi $ (in degrees),

 $$ \Delta\psi=\frac{\sum_{i=0}^{n}\Delta\psi_{i}}{36000000}\quad, $$ 

(22)

where n is the number of rows in Table A4.3 (n equals 63 rows in the table).

3.4.8. Calculate the nutation in obliquity,  $ \Delta\varepsilon $ (in degrees),

 $$ \Delta \varepsilon = \frac {\sum_ {i = 0} ^ {n} \Delta \varepsilon_ {i}}{3 6 0 0 0 0 0 0} $$ 

(23)

3.5. Calculate the true obliquity of the ecliptic,  $ \mathcal{E} $ (in degrees):

3.5.1. Calculate the mean obliquity of the ecliptic, E0 (in arc seconds),

 $$ \begin{array}{l}\varepsilon_{0}=84381.448-4680.93U-1.55U^{2}+1999.25U^{3}-\\51.38U^{4}-249.67U^{5}-39.05U^{6}+7.12U^{7}+\\27.87U^{8}+5.79U^{9}+2.45U^{10},\\ \end{array} $$ 

(24)

where  $ U = JME/10 $.

3.5.2. Calculate the true obliquity of the ecliptic, ε (in degrees),

 $$ \varepsilon=\frac{\varepsilon_{0}}{3600}+\Delta\varepsilon\quad. $$ 

(25)

7

3.6. Calculate the aberration correction,  $ \Delta\tau $ (in degrees):

 $$ \Delta \tau = - \frac {2 0 . 4 8 9 8}{3 6 0 0 * R} $$ 

(26)

3.7. Calculate the apparent sun longitude, λ (in degrees):

 $$ \lambda = \Theta + \Delta \psi + \Delta \tau \quad . $$ 

(27)

3.8. Calculate the apparent sidereal time at Greenwich at any given time, V(in degrees):

3.8.1. Calculate the mean sidereal time at Greenwich, v0 (in degrees),

 $$ \begin{aligned}v_{0}=&280.46061837+360.98564736629*(JD-2451545)+\\&0.000387933*JC^{2}-\frac{JC^{3}}{38710000}\end{aligned} $$ 

(28)

3.8.2. Limit  $ v_{0} $ to the range from  $ 0^{\circ} $ to  $ 360^{\circ} $ as described in step 3.2.6.

3.8.3. Calculate the apparent sidereal time at Greenwich,  $ \nu $ (in degrees),

 $$ \nu=\nu_{0}+\Delta\psi^{*}\cos(\varepsilon). $$ 

(29)

3.9. Calculate the geocentric sun right ascension, α (in degrees):

3.9.1. Calculate the sun right ascension, α (in radians),

 $$ \alpha = A r c \tan 2 (\frac {\sin \lambda * \cos \varepsilon - \tan \beta * \sin \varepsilon}{\cos \lambda}), $$ 

(30)

where  $ \operatorname{Arctan2} $ is an arctangent function that is applied to the numerator and the denominator (instead of the actual division) to maintain the correct quadrant of the  $ \alpha $ where  $ \alpha $ is in the rage from  $ -\pi $ to  $ \pi $.

3.9.2. Calculate α in degrees using Equation 12, then limit it to the range from 0° to 360° using the technique described in step 3.2.6.

3.10. Calculate the geocentric sun declination,  $ \delta $ (in degrees):

 $$ \delta = A r c \sin (\sin \beta^ {*} \cos \varepsilon + \cos \beta^ {*} \sin \varepsilon^ {*} \sin \lambda), $$ 

(31)

8

where $\delta$ is positive or negative if the sun is north or south of the celestial equator, respectively. Then change $\delta$ to degrees using Equation 12.

3.11. Calculate the observer local hour angle, H (in degrees):

 $$ H=\nu+\sigma-\alpha, $$ 

(32)

Where σ is the observer geographical longitude, positive or negative for east or west of Greenwich, respectively.

Limit  $ H $ to the range from  $ 0^{\circ} $ to  $ 360^{\circ} $ using step 3.2.6 and note that it is measured westward from south in this algorithm.

3.12. Calculate the topocentric sun right ascension α′ (in degrees):

“Topocentric” means that the sun position is calculated with respect to the observer local position at the Earth surface.

3.12.1. Calculate the equatorial horizontal parallax of the sun, ξ(in degrees),

 $$ \xi = \frac {8 . 7 9 4}{3 6 0 0 * R}, $$ 

(33)

where R is calculated in step 3.2.8.

3.12.2. Calculate the term u (in radians),

 $$ u = \operatorname{Arc} \tan (0. 9 9 6 6 4 7 1 9 * \tan \varphi), $$ 

(34)

where  $ \varphi $ is the observer geographical latitude, positive or negative if north or south of the equator, respectively. Note that the 0.99664719 number equals (1 - f), where f is the Earth's flattening.

3.12.3. Calculate the term x,

 $$ x = \cos u + \frac {E}{6 3 7 8 1 4 0} * \cos \varphi , $$ 

(35)

where E is the observer elevation (in meters). Note that x equals  $ \rho * \cos \varphi' $ where  $ \rho $ is the observer's distance to the center of Earth, and  $ \varphi' $ is the observer's geocentric latitude.

9

3.12.4. Calculate the term y,

 $$ y = 0. 9 9 6 6 4 7 1 9 * \sin u + \frac {E}{6 3 7 8 1 4 0} * \sin \varphi \quad , $$ 

(36)

note that y equals  $ \rho * \sin \varphi^{\prime} $,

3.12.5. Calculate the parallax in the sun right ascension,  $ \Delta\alpha $ (in degrees),

 $$ \Delta \alpha = A r c \tan 2 (\frac {- x ^ {*} \sin \xi^ {*} \sin H}{\cos \delta - x ^ {*} \sin \xi^ {*} \cos H}) $$ 

(37)

Then change  $ \Delta\alpha $ to degrees using Equation 12.

3.12.6. Calculate the topocentric sun right ascension  $ \alpha^{\prime} $ (in degrees),

 $$ \alpha'=\alpha+\Delta\alpha $$ 

(38)

3.12.7. Calculate the topocentric sun declination,  $ \delta^{\prime} $ (in degrees),

 $$ \delta'=\operatorname{Arc}\tan2\left(\frac{(\sin\delta-y*\sin\xi)*\cos\Delta\alpha}{\cos\delta-x*\sin\xi*\cos H}\right). $$ 

(39)

3.13. Calculate the topocentric local hour angle, H' (in degrees),

 $$ H'=H-\Delta\alpha $$ 

(40)

3.14. Calculate the topocentric zenith angle, θ(in degrees):

3.14.1. Calculate the topocentric elevation angle without atmospheric refraction correction, e₀ (in degrees),

 $$ e_{0}=Arc\sin(\sin\varphi^{*}\sin\delta+\cos\varphi^{*}\cos\delta^{*}\cos H') $$ 

(41)

Then change  $ e_{0} $ to degrees using Equation 12.

3.14.2. Calculate the atmospheric refraction correction,  $ \Delta e $ (in degrees),

 $$ \Delta e = \frac {P}{1 0 1 0} * \frac {2 8 3}{2 7 3 + T} * \frac {1 . 0 2}{6 0 * \tan (e _ {0} + \frac {1 0 . 3}{e _ {0} + 5 . 1 1})}~, $$ 

(42)

Note that  $ \Delta e = 0 $ when the sun is below the horizon.

10

where,

- P is the annual average local pressure (in millibars).

- T is the annual average local temperature (in °C).

- e_0 is in degrees. Calculate the tangent argument in degrees, then convert to radians if required by calculator or computer.

3.14.3. Calculate the topocentric elevation angle, e (in degrees),

 $$ e = e _ {0} + \Delta e \quad . $$ 

(43)

3.14.4. Calculate the topocentric zenith angle,  $ \theta $ (in degrees),

 $$ \theta=90-e\quad. $$ 

(44)

3.15. Calculate the topocentric azimuth angle, Φ(in degrees):

3.15.1. Calculate the topocentric astronomers azimuth angle,  $ \Gamma $(in degrees),

 $$ \Gamma = A r c \tan 2 (\frac {\sin H '}{\cos H ' * \sin \varphi - \tan \delta ' * \cos \varphi}) , $$ 

(45)

Change  $ \Gamma $ to degrees using Equation 12, then limit it to the range from  $ 0^{\circ} $ to  $ 360^{\circ} $ using step 3.2.6. Note that  $ \Gamma $ is measured \underline{westward} from \underline{south}.

3.15.2. Calculate the topocentric azimuth angle, Φ for navigators and solar radiation users (in degrees),

 $$ \Phi=\Gamma+180, $$ 

(46)

Limit Φ to the range from 0° to 360° using step 3.2.6. Note that Φ is measured eastward from north.

3.16. Calculate the incidence angle for a surface oriented in any direction, I (in degrees):

 $$ I = A r c \cos (\cos \theta * \cos \omega + \sin \omega * \sin \theta * \cos (\Gamma - \gamma)) \tag {,} $$ 

(47)

where,

- ω is the slope of the surface measured from the horizontal plane.

-  $ \gamma $ is the surface azimuth rotation angle, measured from south to the projection of the surface normal on the horizontal plane, positive or negative if oriented west or east from south, respectively.

11

4. SPA Evaluation and Conclusion

Because the solar zenith, azimuth, and incidence angles are not reported in the Astronomical Almanac (AA), the following sun parameters are used for the evaluation: The main parameters (ecliptic longitude and latitude for the mean Equinox of date, apparent right ascension, apparent declination), and the correcting parameters (nutation in longitude, nutation in obliquity, obliquity of ecliptic, and true geometric distance). Exact trigonometric functions are used with the AA reported sun parameters to calculate the solar zenith and azimuth angles, therefore it is adequate to evaluate the SPA uncertainty using these parameters. To evaluate the uncertainty of the SPA, we chose the second day of each month, for each of the years 1994, 1995, 1996, and 2004, at 0-hour Terrestrial Time (TT). Figures 2 shows that the maximum difference between the AA and SPA main parameters is -0.00015°. Figure 3 shows that the maximum difference between the AA and SPA for calculating the zenith or azimuth angle is 0.00003° and 0.00008°, respectively. This implies that the SPA is well within the stated uncertainty of ± 0.0003°.

12

Figure 1. Uncertainty of cosine the solar zenith angle resulting from 0.01° and 0.0003° uncertainty in the angle calculation

13

Figure 2. Difference between the Almanac and SPA for the ecliptic longitude, ecliptic latitude, apparent right ascension, and apparent declination on the second day of each month at 0-TT for the years 1994, 1995, 1996, and 2004

14

Figure 3. Difference between the Almanac and SPA for the solar zenith and azimuth angles on the second day of each month at 0-TT for the years 1994, 1995, 1996, 2004

15

References

1. Blanco-Muriel, M., et al. “Computing the Solar Vector”. Solar Energy. Vol. 70, No. 5, 2001; pp. 431-441, 2001, Great Britain.

2. Michalsky, J. J. “The Astronomical Almanac’s Algorithm for Approximate Solar Position (1950-2050)”. Solar Energy. Vol. 40, No. 3, 1988; pp. 227-235, USA.

3. Meeus, J. “Astronomical Algorithms”. Second edition 1998, Willmann-Bell, Inc., Richmond, Virginia, USA.

4. Iqbal, M. "An Introduction to Solar Radiation". New York: 1983; pp. 23-25.

5. The Astronomical Almanac. Norwich:2004.

6. The U.S. Naval Observatory. Washington, DC, http://www.usno.navy.mil/.

16

Appendix

Note that some of the symbols used in the appendix are independent from the symbols used in the main report.

A.1. Equation of Time

The Equation of Time, E, is the difference between solar apparent and mean time. Use the following equation to calculate E (in degrees),

 $$ E=M-0.0057183-\alpha+\Delta\psi^{*}\cos\varepsilon, $$ 

(A1)

where,

- M is the sun's mean longitude (in degrees),

 $$ M = 280.4664567 + 360007.6982779 \cdot JME + 0.03032028 \cdot JME^{2} + \frac{JME^{3}}{49931} - \frac{JME^{4}}{15300} - \frac{JME^{5}}{2000000}, $$ 

(A2)

where JME is the Julian Ephemeris Millennium calculated from Equation 8, and M is limited to the range from 0° to 360° using step 3.2.6.

- α is the geocentric right ascention, from Equation 30 (in degrees).

-  $ \Delta \psi $ is the nutation in longitude, from Equation 22 (in degrees).

- ε is the obliquity of the ecliptic, from Equation 25 (in degrees).

Multiply E by 4 to change its unit from degrees to minutes of time. Limit E if its absolute value is greater than 20 minutes, by adding or subtracting 1440.

A.2. Sunrise, Sun Transit, and Sunset

The value of  $ 0.5667^{\circ} $ is typically adopted for the atmospheric refraction at sunrise and sunset times. Thus for the sun radius of  $ 0.26667^{\circ} $, the value  $ -0.8333^{\circ} $ of sun elevation ( $ h'_{0} $) is chosen to calculate the times of sunrise and sunset. On the other hand, the sun transit is the time when the center of the sun reaches the local meridian.

A.2.1. Calculate the apparent sidereal time at Greenwich at 0 UT, v(in degrees), using Equation 29.

A.2.2. Calculate the geocentric right ascension and declination at 0 TT, using Equations 30 and 31, for the day before the day of interest (D_1), the day of interest (D_0), $ \alpha_{-1}\quad \delta_{-1} $ then the day after  $ (D_{+1}) $. Denote the values as  $ \alpha_{0}\quad \delta_{0}\quad $ , in degrees.

A-1

 $$ \alpha_{+1}\quad\delta_{+1} $$ 

A.2.3. Calculate the approximate sun transit time, m0 , in fraction of day,

 $$ m _ {0} = \frac {\alpha_ {0} - \sigma - \nu}{3 6 0}, $$ 

(A3)

where  $ \sigma $ is the observer geographical longitude, in degrees, positive east of Greenwich..

A.2.4. Calculate the local hour angle corresponding to the sun elevation equals -0.8333°, $H_{0}$,

 $$ H _ {0} = A r c \cos (\frac {\sin h _ {0} ^ {\prime} - \sin \varphi^ {*} \sin \delta_ {0}}{\cos \varphi^ {*} \cos \delta_ {0}}) , $$ 

(A4)

where,

 $ - h^{\prime} 0 $ equals -0.8333°.

- φ is the observer geographical latitude, in degrees, positive north of the equator.

Note that if the argument of the Arccosine is not in the range from -1 to 1, it means that the sun is always above or below the horizon for that day.

Change  $ H_{0} $ to degrees using Equation 12, then limit it to the range from 0° to 180° using step 3.2.6 and replacing 360 by 180.

A.2.5. Calculate the approximate sunrise time, m1 , in fraction of day,

 $$ m _ {1} = m _ {0} - \frac {H _ {0}}{3 6 0}. $$ 

(A5)

A.2.6. Calculate the approximate sunset time, m2 , in fraction of day,

 $$ m _ {2} = m _ {0} + \frac {H _ {0}}{3 6 0}. $$ 

(A6)

A.2.7. Limit the values of $m_{0}$, $m_{1}$, and $m_{2}$ to a value between 0 and 1 fraction of day using step 3.2.6 and replacing 360 by 1.

A-2

A.2.8. Calculate the sidereal time at Greenwich, in degrees, for the sun transit, sunrise, and sunset, V_i ,

 $$ \nu_{i}=\nu+360.985647*m_{i}\quad, $$ 

(A7)

where i equals 0, 1, and 2 for sun transit, sunrise, and sunset, respectively.

A.2.9. Calculate the terms ni ,

 $$ n _ {i} = m _ {i} + \frac {\Delta T}{8 6 4 0 0}, $$ 

(A8)

where  $ \Delta T = TT - UT $.

A.2.10. Calculate the values  $ \alpha'_i $ and  $ \delta'_i $, in degrees, where  $ i $ equals 0, 1, and 2,

where,

 $$ \alpha_{i}^{\prime}=\alpha_{0}+\frac{n_{i}(a+b+c^{*}n_{i})}{2}\quad, $$ 

(A9)

and,

 $$ \delta^{'}_{i}=\delta_{0}+\frac{n_{i}(a^{\prime}+b^{\prime}+c^{\prime*}n_{i})}{2}, $$ 

(A10)

where,

- a and a' equal  $ (\alpha_0 - \alpha_{-1}) $ and  $ (\delta_0 - \delta_{-1}) $, respectively.

- b and b' equal  $ (\alpha_{+1} - \alpha_0) $ and  $ (\delta_{+1} - \delta_0) $, respectively

- c and c' equal  $ (b - a) $ and  $ (b' - a') $, respectively.

If the absolute value of a, a', b, or b' is greater than 2, then limit its value between 0 and 1 as shown in step A.2.7.

A.2.11. Calculate the local hour angle for the sun transit, sunrise, and sunset, H'i (in degrees),

 $$ H'_{i}=v_{i}+\sigma-\alpha'_{i}. $$ 

(A11)

 $ H'_i $ in this case is measured as positive westward from the meridian, and negative eastward from the meridian. Thus limit  $ H'_i $ between  $ -180^\circ $ and  $ 180^\circ $. To preserve the quadrant sign of  $ H'_i $ limit it to  $ \pm 360^\circ $ first, then if  $ H'_i $ is less than or equal  $ -180^\circ $, then add  $ 360^\circ $ to force it's value to be between  $ 0^\circ $ and  $ 180^\circ $. And if  $ H'_i $ is greater than or equal  $ 180^\circ $, then add  $ -360^\circ $ to force it's value to be between  $ 0^\circ $ and  $ -180^\circ $.

A.2.12. Calculate the sun altitude for the sun transit, sunrise, and sunset, h_i (in degrees),

A-3

 $$ h_{i}=Arc\sin(\sin\varphi^{*}\sin\delta'_{i}+\cos\varphi^{*}\cos\delta'_{i}*\cos H'_{i}) $$ 

(A12)

A.2.13. Calculate the sun transit, T (in fraction of day),

 $$ T = m _ {0} - \frac {H _ {0}}{3 6 0}. $$ 

(A13)

A.2.14. Calculate the sunrise, R (in fraction of day),

 $$ R = m _ {1} + \frac {h _ {1} - h _ {0} ^ {\prime}}{3 6 0 * \cos \delta_ {1} ^ {\prime} * \cos \varphi_ {*} \sin H _ {1}}. $$ 

(A14)

A.2.15. Calculate the sunset, S (in fraction of day), by using Equation A14 and replacing R by S, and replacing the suffix number 1 by 2.

The fraction of day value is changed to UT by multiplying the value by 24.

To evaluate the uncertainty of the SPA, we chose the second day of each month, for each of the years 1994, 1995, 1996, and 2004, at 0-hour Terrestrial Time (TT). Figure A2.1 shows that the maximum difference between the AA and SPA sun transit time is -0.23 seconds.

Because the sunrise and sunset are recorded in the AA to a one minute resolution, we compared the SPA calculations at only three data points at Greenwich meridian at 0-UT. The comparison result in Table A2.1 shows that the maximum difference between AA and SPA is 15.4 seconds (0.26 minute), which is well within the AA resolution of one minute.

Note that UT can be changed to local time by adding the time zone as a fraction of a day (time zone is divided by 24), and limiting the result to the range from 0 to 1.

Table A2.1. The AA and SPA Results for Sunrise and Sunset at Greenwich Meridian at 0-UT

<table><tr><td rowspan="2">Date</td><td rowspan="2">ObserverLatitude</td><td colspan="2">Sunrise</td><td colspan="2">Sunset</td></tr><tr><td>AA</td><td>SPA</td><td>AA</td><td>SPA</td></tr><tr><td>January 2, 1994</td><td>35°</td><td>7:08</td><td>7:08:12.8</td><td>17:00</td><td>16:59:55.9</td></tr><tr><td>July 5, 1996</td><td>-35°</td><td>7:08</td><td>7:08:15.4</td><td>17:00</td><td>17:01:04.5</td></tr><tr><td>December 4, 2004</td><td>-35°</td><td>4:39</td><td>4:38:57.1</td><td>19:02</td><td>19:02:2.5</td></tr></table>

A-4

Figure A2.1. Difference between the Almanac and SPA for the Ephemeris Transit on the second day of each month at 0-TT for the years 1994, 1995, 1996, 2004

A-5

A.3. Calculation of Calendar Date from Julian Day

A.3.1. Add 0.5 to the Julian Day (JD), then record the integer of the result as Z, and the fraction decimal as F.

A.3.2. If Z is less than 2299161, then record A equals Z. Else, calculate the term B,

 $$ B = I N T (\frac {Z - 1 8 6 7 2 1 6 . 2 5}{3 6 5 2 4 . 2 5}) $$ 

(A15)

Then calculate the term A,

 $$ A = Z + 1 + B - I N T (\frac {B}{4}). $$ 

(A16)

A.3.3. Calculate the term C,

 $$ C = A + 1 5 2 4. $$ 

(A17)

A.3.4. Calculate the term D,

 $$ D = I N T (\frac {C - 1 2 2 . 1}{3 6 5 . 2 5}) $$ 

(A18)

A.3.5. Calculate the term G,

 $$ G = I N T (3 6 5. 2 5 * D) $$ 

(A19)

A.3.6. Calculate the term I,

 $$ I = I N T (\frac {C - G}{3 0 . 6 0 0 1}) $$ 

(A20)

A.3.7. Calculate the day number of the month with decimals, d,

 $$ d = C - G - I N T (3 0. 6 0 0 1 * I) + F. $$ 

(A21)

A.3.8. Calculate the month number, m,

 $$ \begin{aligned}m&=I-1,\quad IF\,I<14\quad,\\m&=I-13,\quad IF\,I\geq14\quad.\end{aligned} $$ 

(A22)

A-6

A.3.9. Calculate the year, y,

 $$ \begin{array}{l}y=D-4716,\quad IFm>2,\\y=D-4715,\quad IFm\leq2.\\ \end{array} $$ 

(A23)

Note that if local time is used to calculate the JD, then the local time zone is added to the JD in step A.3.1 to calculate the local Calendar Date.

A.4. Tables

Table A4.1. Examples for Testing any Program to Calculate the Julian Day

<table><tr><td>Date</td><td>UT</td><td>JD</td><td>Date</td><td>UT</td><td>JD</td></tr><tr><td>January 1, 2000</td><td>12:00:00</td><td>2451545.0</td><td>December 31, 1600</td><td>00:00:00</td><td>2305812.5</td></tr><tr><td>January 1, 1999</td><td>00:00:00</td><td>2451179.5</td><td>April 10, 837</td><td>07:12:00</td><td>2026871.8</td></tr><tr><td>January 27, 1987</td><td>00:00:00</td><td>2446822.5</td><td>December 31, -123</td><td>00:00:00</td><td>1676496.5</td></tr><tr><td>June 19, 1987</td><td>12:00:00</td><td>2446966.0</td><td>January 1, -122</td><td>00:00:00</td><td>1676497.5</td></tr><tr><td>January 27, 1988</td><td>00:00:00</td><td>2447187.5</td><td>July 12, -1000</td><td>12:00:00</td><td>1356001.0</td></tr><tr><td>June 19, 1988</td><td>12:00:00</td><td>2447332.0</td><td>February 29, -1000</td><td>00:00:00</td><td>1355866.5</td></tr><tr><td>January 1, 1900</td><td>00:00:00</td><td>2415020.5</td><td>August 17, -1001</td><td>21:36:00</td><td>1355671.4</td></tr><tr><td>January 1, 1600</td><td>00:00:00</td><td>2305447.5</td><td>January 1, -4712</td><td>12:00:00</td><td>0.0</td></tr></table>

Table A4.2. Earth Periodic Terms

<table><tr><td>Term</td><td>Row Number</td><td>A</td><td>B</td><td>C</td></tr><tr><td>L0</td><td>0</td><td>175347046</td><td>0</td><td>0</td></tr><tr><td></td><td>1</td><td>3341656</td><td>4.6692568</td><td>6283.07585</td></tr><tr><td></td><td>2</td><td>34894</td><td>4.6261</td><td>12566.1517</td></tr><tr><td></td><td>3</td><td>3497</td><td>2.7441</td><td>5753.3849</td></tr><tr><td></td><td>4</td><td>3418</td><td>2.8289</td><td>3.5231</td></tr><tr><td></td><td>5</td><td>3136</td><td>3.6277</td><td>77713.7715</td></tr><tr><td></td><td>6</td><td>2676</td><td>4.4181</td><td>7860.4194</td></tr><tr><td></td><td>7</td><td>2343</td><td>6.1352</td><td>3930.2097</td></tr><tr><td></td><td>8</td><td>1324</td><td>0.7425</td><td>11506.7698</td></tr><tr><td></td><td>9</td><td>1273</td><td>2.0371</td><td>529.691</td></tr><tr><td></td><td>10</td><td>1199</td><td>1.1096</td><td>1577.3435</td></tr><tr><td>11</td><td>990</td><td>5.233</td><td>5884.927</td></tr><tr><td>12</td><td>902</td><td>2.045</td><td>26.298</td></tr><tr><td>13</td><td>857</td><td>3.508</td><td>398.149</td></tr><tr><td>14</td><td>780</td><td>1.179</td><td>5223.694</td></tr><tr><td>15</td><td>753</td><td>2.533</td><td>5507.553</td></tr><tr><td>16</td><td>505</td><td>4.583</td><td>18849.228</td></tr><tr><td>17</td><td>492</td><td>4.205</td><td>775.523</td></tr><tr><td>18</td><td>357</td><td>2.92</td><td>0.067</td></tr><tr><td>19</td><td>317</td><td>5.849</td><td>11790.629</td></tr><tr><td>20</td><td>284</td><td>1.899</td><td>796.298</td></tr><tr><td>21</td><td>271</td><td>0.315</td><td>10977.079</td></tr><tr><td>22</td><td>243</td><td>0.345</td><td>5486.778</td></tr><tr><td>23</td><td>206</td><td>4.806</td><td>2544.314</td></tr><tr><td>24</td><td>205</td><td>1.869</td><td>5573.143</td></tr><tr><td>25</td><td>202</td><td>2.458</td><td>6069.777</td></tr><tr><td>26</td><td>156</td><td>0.833</td><td>213.299</td></tr><tr><td>27</td><td>132</td><td>3.411</td><td>2942.463</td></tr><tr><td>28</td><td>126</td><td>1.083</td><td>20.775</td></tr><tr><td>29</td><td>115</td><td>0.645</td><td>0.98</td></tr><tr><td>30</td><td>103</td><td>0.636</td><td>4694.003</td></tr><tr><td>31</td><td>102</td><td>0.976</td><td>15720.839</td></tr><tr><td>32</td><td>102</td><td>4.267</td><td>7.114</td></tr><tr><td>33</td><td>99</td><td>6.21</td><td>2146.17</td></tr><tr><td>34</td><td>98</td><td>0.68</td><td>155.42</td></tr><tr><td>35</td><td>86</td><td>5.98</td><td>161000.69</td></tr><tr><td>36</td><td>85</td><td>1.3</td><td>6275.96</td></tr><tr><td>37</td><td>85</td><td>3.67</td><td>71430.7</td></tr><tr><td>38</td><td>80</td><td>1.81</td><td>17260.15</td></tr><tr><td>39</td><td>79</td><td>3.04</td><td>12036.46</td></tr><tr><td>40</td><td>75</td><td>1.76</td><td>5088.63</td></tr><tr><td>41</td><td>74</td><td>3.5</td><td>3154.69</td></tr><tr><td>42</td><td>74</td><td>4.68</td><td>801.82</td></tr><tr><td>43</td><td>70</td><td>0.83</td><td>9437.76</td></tr><tr><td>44</td><td>62</td><td>3.98</td><td>8827.39</td></tr><tr><td></td><td>45</td><td>61</td><td>1.82</td><td>7084.9</td></tr><tr><td></td><td>46</td><td>57</td><td>2.78</td><td>6286.6</td></tr><tr><td></td><td>47</td><td>56</td><td>4.39</td><td>14143.5</td></tr><tr><td></td><td>48</td><td>56</td><td>3.47</td><td>6279.55</td></tr><tr><td></td><td>49</td><td>52</td><td>0.19</td><td>12139.55</td></tr><tr><td></td><td>50</td><td>52</td><td>1.33</td><td>1748.02</td></tr><tr><td></td><td>51</td><td>51</td><td>0.28</td><td>5856.48</td></tr><tr><td></td><td>52</td><td>49</td><td>0.49</td><td>1194.45</td></tr><tr><td></td><td>53</td><td>41</td><td>5.37</td><td>8429.24</td></tr><tr><td></td><td>54</td><td>41</td><td>2.4</td><td>19651.05</td></tr><tr><td></td><td>55</td><td>39</td><td>6.17</td><td>10447.39</td></tr><tr><td></td><td>56</td><td>37</td><td>6.04</td><td>10213.29</td></tr><tr><td></td><td>57</td><td>37</td><td>2.57</td><td>1059.38</td></tr><tr><td></td><td>58</td><td>36</td><td>1.71</td><td>2352.87</td></tr><tr><td></td><td>59</td><td>36</td><td>1.78</td><td>6812.77</td></tr><tr><td></td><td>60</td><td>33</td><td>0.59</td><td>17789.85</td></tr><tr><td></td><td>61</td><td>30</td><td>0.44</td><td>83996.85</td></tr><tr><td></td><td>62</td><td>30</td><td>2.74</td><td>1349.87</td></tr><tr><td></td><td>63</td><td>25</td><td>3.16</td><td>4690.48</td></tr><tr><td>L1</td><td>0</td><td>628331966747</td><td>0</td><td>0</td></tr><tr><td></td><td>1</td><td>206059</td><td>2.678235</td><td>6283.07585</td></tr><tr><td></td><td>2</td><td>4303</td><td>2.6351</td><td>12566.1517</td></tr><tr><td></td><td>3</td><td>425</td><td>1.59</td><td>3.523</td></tr><tr><td></td><td>4</td><td>119</td><td>5.796</td><td>26.298</td></tr><tr><td></td><td>5</td><td>109</td><td>2.966</td><td>1577.344</td></tr><tr><td></td><td>6</td><td>93</td><td>2.59</td><td>18849.23</td></tr><tr><td></td><td>7</td><td>72</td><td>1.14</td><td>529.69</td></tr><tr><td></td><td>8</td><td>68</td><td>1.87</td><td>398.15</td></tr><tr><td></td><td>9</td><td>67</td><td>4.41</td><td>5507.55</td></tr><tr><td></td><td>10</td><td>59</td><td>2.89</td><td>5223.69</td></tr><tr><td></td><td>11</td><td>56</td><td>2.17</td><td>155.42</td></tr><tr><td></td><td>12</td><td>45</td><td>0.4</td><td>796.3</td></tr><tr><td></td><td>13</td><td>36</td><td>0.47</td><td>775.52</td></tr><tr><td></td><td>14</td><td>29</td><td>2.65</td><td>7.11</td></tr><tr><td>15</td><td>21</td><td>5.34</td><td>0.98</td></tr><tr><td>16</td><td>19</td><td>1.85</td><td>5486.78</td></tr><tr><td>17</td><td>19</td><td>4.97</td><td>213.3</td></tr><tr><td>18</td><td>17</td><td>2.99</td><td>6275.96</td></tr><tr><td>19</td><td>16</td><td>0.03</td><td>2544.31</td></tr><tr><td>20</td><td>16</td><td>1.43</td><td>2146.17</td></tr><tr><td>21</td><td>15</td><td>1.21</td><td>10977.08</td></tr><tr><td>22</td><td>12</td><td>2.83</td><td>1748.02</td></tr><tr><td>23</td><td>12</td><td>3.26</td><td>5088.63</td></tr><tr><td>24</td><td>12</td><td>5.27</td><td>1194.45</td></tr><tr><td>25</td><td>12</td><td>2.08</td><td>4694</td></tr><tr><td>26</td><td>11</td><td>0.77</td><td>553.57</td></tr><tr><td>27</td><td>10</td><td>1.3</td><td>6286.6</td></tr><tr><td>28</td><td>10</td><td>4.24</td><td>1349.87</td></tr><tr><td>29</td><td>9</td><td>2.7</td><td>242.73</td></tr><tr><td>30</td><td>9</td><td>5.64</td><td>951.72</td></tr><tr><td>31</td><td>8</td><td>5.3</td><td>2352.87</td></tr><tr><td>32</td><td>6</td><td>2.65</td><td>9437.76</td></tr><tr><td>33</td><td>6</td><td>4.67</td><td>4690.48</td></tr><tr><td>L2</td><td>0</td><td>0</td><td>0</td></tr><tr><td>1</td><td>8720</td><td>1.0721</td><td>6283.0758</td></tr><tr><td>2</td><td>309</td><td>0.867</td><td>12566.152</td></tr><tr><td>3</td><td>27</td><td>0.05</td><td>3.52</td></tr><tr><td>4</td><td>16</td><td>5.19</td><td>26.3</td></tr><tr><td>5</td><td>16</td><td>3.68</td><td>155.42</td></tr><tr><td>6</td><td>10</td><td>0.76</td><td>18849.23</td></tr><tr><td>7</td><td>9</td><td>2.06</td><td>77713.77</td></tr><tr><td>8</td><td>7</td><td>0.83</td><td>775.52</td></tr><tr><td>9</td><td>5</td><td>4.66</td><td>1577.34</td></tr><tr><td>10</td><td>4</td><td>1.03</td><td>7.11</td></tr><tr><td>11</td><td>4</td><td>3.44</td><td>5573.14</td></tr><tr><td>12</td><td>3</td><td>5.14</td><td>796.3</td></tr><tr><td>13</td><td>3</td><td>6.05</td><td>5507.55</td></tr><tr><td>14</td><td>3</td><td>1.19</td><td>242.73</td></tr></table>

A-7

A-8

A-9

A-10

<table><tr><td></td><td>15</td><td>3</td><td>6.12</td><td>529.69</td></tr><tr><td></td><td>16</td><td>3</td><td>0.31</td><td>398.15</td></tr><tr><td></td><td>17</td><td>3</td><td>2.28</td><td>553.57</td></tr><tr><td></td><td>18</td><td>2</td><td>4.38</td><td>5223.69</td></tr><tr><td></td><td>19</td><td>2</td><td>3.75</td><td>0.98</td></tr><tr><td>L3</td><td>0</td><td>289</td><td>5.844</td><td>6283.076</td></tr><tr><td></td><td>1</td><td>35</td><td>0</td><td>0</td></tr><tr><td></td><td>2</td><td>17</td><td>5.49</td><td>12566.15</td></tr><tr><td></td><td>3</td><td>3</td><td>5.2</td><td>155.42</td></tr><tr><td></td><td>4</td><td>1</td><td>4.72</td><td>3.52</td></tr><tr><td></td><td>5</td><td>1</td><td>5.3</td><td>18849.23</td></tr><tr><td></td><td>6</td><td>1</td><td>5.97</td><td>242.73</td></tr><tr><td>L4</td><td>0</td><td>114</td><td>3.142</td><td>0</td></tr><tr><td></td><td>1</td><td>8</td><td>4.13</td><td>6283.08</td></tr><tr><td></td><td>2</td><td>1</td><td>3.84</td><td>12566.15</td></tr><tr><td>L5</td><td>0</td><td>1</td><td>3.14</td><td>0</td></tr><tr><td>B0</td><td>0</td><td>280</td><td>3.199</td><td>84334.662</td></tr><tr><td></td><td>1</td><td>102</td><td>5.422</td><td>5507.553</td></tr><tr><td></td><td>2</td><td>80</td><td>3.88</td><td>5223.69</td></tr><tr><td></td><td>3</td><td>44</td><td>3.7</td><td>2352.87</td></tr><tr><td></td><td>4</td><td>32</td><td>4</td><td>1577.34</td></tr><tr><td>B1</td><td>0</td><td>9</td><td>3.9</td><td>5507.55</td></tr><tr><td></td><td>1</td><td>6</td><td>1.73</td><td>5223.69</td></tr><tr><td>R0</td><td>0</td><td>100013989</td><td>0</td><td>0</td></tr><tr><td></td><td>1</td><td>1670700</td><td>3.0984635</td><td>6283.07585</td></tr><tr><td></td><td>2</td><td>13956</td><td>3.05525</td><td>12566.1517</td></tr><tr><td></td><td>3</td><td>3084</td><td>5.1985</td><td>77713.7715</td></tr><tr><td></td><td>4</td><td>1628</td><td>1.1739</td><td>5753.3849</td></tr><tr><td></td><td>5</td><td>1576</td><td>2.8469</td><td>7860.4194</td></tr><tr><td></td><td>6</td><td>925</td><td>5.453</td><td>11506.77</td></tr><tr><td></td><td>7</td><td>542</td><td>4.564</td><td>3930.21</td></tr><tr><td></td><td>8</td><td>472</td><td>3.661</td><td>5884.927</td></tr><tr><td></td><td>9</td><td>346</td><td>0.964</td><td>5507.553</td></tr><tr><td></td><td>10</td><td>329</td><td>5.9</td><td>5223.694</td></tr><tr><td>11</td><td>307</td><td>0.299</td><td>5573.143</td></tr><tr><td>12</td><td>243</td><td>4.273</td><td>11790.629</td></tr><tr><td>13</td><td>212</td><td>5.847</td><td>1577.344</td></tr><tr><td>14</td><td>186</td><td>5.022</td><td>10977.079</td></tr><tr><td>15</td><td>175</td><td>3.012</td><td>18849.228</td></tr><tr><td>16</td><td>110</td><td>5.055</td><td>5486.778</td></tr><tr><td>17</td><td>98</td><td>0.89</td><td>6069.78</td></tr><tr><td>18</td><td>86</td><td>5.69</td><td>15720.84</td></tr><tr><td>19</td><td>86</td><td>1.27</td><td>161000.69</td></tr><tr><td>20</td><td>65</td><td>0.27</td><td>17260.15</td></tr><tr><td>21</td><td>63</td><td>0.92</td><td>529.69</td></tr><tr><td>22</td><td>57</td><td>2.01</td><td>83996.85</td></tr><tr><td>23</td><td>56</td><td>5.24</td><td>71430.7</td></tr><tr><td>24</td><td>49</td><td>3.25</td><td>2544.31</td></tr><tr><td>25</td><td>47</td><td>2.58</td><td>775.52</td></tr><tr><td>26</td><td>45</td><td>5.54</td><td>9437.76</td></tr><tr><td>27</td><td>43</td><td>6.01</td><td>6275.96</td></tr><tr><td>28</td><td>39</td><td>5.36</td><td>4694</td></tr><tr><td>29</td><td>38</td><td>2.39</td><td>8827.39</td></tr><tr><td>30</td><td>37</td><td>0.83</td><td>19651.05</td></tr><tr><td>31</td><td>37</td><td>4.9</td><td>12139.55</td></tr><tr><td>32</td><td>36</td><td>1.67</td><td>12036.46</td></tr><tr><td>33</td><td>35</td><td>1.84</td><td>2942.46</td></tr><tr><td>34</td><td>33</td><td>0.24</td><td>7084.9</td></tr><tr><td>35</td><td>32</td><td>0.18</td><td>5088.63</td></tr><tr><td>36</td><td>32</td><td>1.78</td><td>398.15</td></tr><tr><td>37</td><td>28</td><td>1.21</td><td>6286.6</td></tr><tr><td>38</td><td>28</td><td>1.9</td><td>6279.55</td></tr><tr><td>39</td><td>26</td><td>4.59</td><td>10447.39</td></tr><tr><td>RI</td><td>0</td><td>103019</td><td>1.10749</td></tr><tr><td>1</td><td>1721</td><td>1.0644</td><td>12566.1517</td></tr><tr><td>2</td><td>702</td><td>3.142</td><td>0</td></tr><tr><td>3</td><td>32</td><td>1.02</td><td>18849.23</td></tr><tr><td>4</td><td>31</td><td>2.84</td><td>5507.55</td></tr><tr><td></td><td>5</td><td>25</td><td>1.32</td><td>5223.69</td></tr><tr><td></td><td>6</td><td>18</td><td>1.42</td><td>1577.34</td></tr><tr><td></td><td>7</td><td>10</td><td>5.91</td><td>10977.08</td></tr><tr><td></td><td>8</td><td>9</td><td>1.42</td><td>6275.96</td></tr><tr><td></td><td>9</td><td>9</td><td>0.27</td><td>5486.78</td></tr><tr><td>R2</td><td>0</td><td>4359</td><td>5.7846</td><td>6283.0758</td></tr><tr><td></td><td>1</td><td>124</td><td>5.579</td><td>12566.152</td></tr><tr><td></td><td>2</td><td>12</td><td>3.14</td><td>0</td></tr><tr><td></td><td>3</td><td>9</td><td>3.63</td><td>77713.77</td></tr><tr><td></td><td>4</td><td>6</td><td>1.87</td><td>5573.14</td></tr><tr><td></td><td>5</td><td>3</td><td>5.47</td><td>18849.23</td></tr><tr><td>R3</td><td>0</td><td>145</td><td>4.273</td><td>6283.076</td></tr><tr><td></td><td>1</td><td>7</td><td>3.92</td><td>12566.15</td></tr><tr><td>R4</td><td>0</td><td>4</td><td>2.56</td><td>6283.08</td></tr></table>

A-11

A-12

Table A4.3. Periodic Terms for the Nutation in Longitude and Obliquity

<table><tr><td colspan="5">Coefficients for Sin terms</td><td colspan="2">Coefficients for  $\Delta\psi$</td><td colspan="2">Coefficients for  $\Delta e$</td></tr><tr><td>Y0</td><td>Y1</td><td>Y2</td><td>Y3</td><td>Y4</td><td>a</td><td>b</td><td>c</td><td>d</td></tr><tr><td>0</td><td>0</td><td>0</td><td>0</td><td>1</td><td>-171996</td><td>-174.2</td><td>92025</td><td>8.9</td></tr><tr><td>-2</td><td>0</td><td>0</td><td>2</td><td>2</td><td>-13187</td><td>-1.6</td><td>5736</td><td>-3.1</td></tr><tr><td>0</td><td>0</td><td>0</td><td>2</td><td>2</td><td>-2274</td><td>-0.2</td><td>977</td><td>-0.5</td></tr><tr><td>0</td><td>0</td><td>0</td><td>0</td><td>2</td><td>2062</td><td>0.2</td><td>-895</td><td>0.5</td></tr><tr><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1426</td><td>-3.4</td><td>54</td><td>-0.1</td></tr><tr><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>712</td><td>0.1</td><td>-7</td><td></td></tr><tr><td>-2</td><td>1</td><td>0</td><td>2</td><td>2</td><td>-517</td><td>1.2</td><td>224</td><td>-0.6</td></tr><tr><td>0</td><td>0</td><td>0</td><td>2</td><td>1</td><td>-386</td><td>-0.4</td><td>200</td><td></td></tr><tr><td>0</td><td>0</td><td>1</td><td>2</td><td>2</td><td>-301</td><td></td><td>129</td><td>-0.1</td></tr><tr><td>-2</td><td>-1</td><td>0</td><td>2</td><td>2</td><td>217</td><td>-0.5</td><td>-95</td><td>0.3</td></tr><tr><td>-2</td><td>0</td><td>1</td><td>0</td><td>0</td><td>-158</td><td></td><td></td><td></td></tr><tr><td>-2</td><td>0</td><td>0</td><td>2</td><td>1</td><td>129</td><td>0.1</td><td>-70</td><td></td></tr><tr><td>0</td><td>0</td><td>-1</td><td>2</td><td>2</td><td>123</td><td></td><td>-53</td><td></td></tr><tr><td>2</td><td>0</td><td>0</td><td>0</td><td>0</td><td>63</td><td></td><td></td><td></td></tr><tr><td>0</td><td>0</td><td>1</td><td>0</td><td>1</td><td>63</td><td>0.1</td><td>-33</td><td></td></tr><tr><td>2</td><td>0</td><td>-1</td><td>2</td><td>2</td><td>-59</td><td></td><td>26</td><td></td></tr><tr><td>0</td><td>0</td><td>-1</td><td>0</td><td>1</td><td>-58</td><td>-0.1</td><td>32</td><td></td></tr><tr><td>0</td><td>0</td><td>1</td><td>2</td><td>1</td><td>-51</td><td></td><td>27</td><td></td></tr><tr><td>-2</td><td>0</td><td>2</td><td>0</td><td>0</td><td>48</td><td></td><td></td><td></td></tr><tr><td>0</td><td>0</td><td>-2</td><td>2</td><td>1</td><td>46</td><td></td><td>-24</td><td></td></tr><tr><td>2</td><td>0</td><td>0</td><td>2</td><td>2</td><td>-38</td><td></td><td>16</td><td></td></tr><tr><td>0</td><td>0</td><td>2</td><td>2</td><td>2</td><td>-31</td><td></td><td>13</td><td></td></tr><tr><td>0</td><td>0</td><td>2</td><td>0</td><td>0</td><td>29</td><td></td><td></td><td></td></tr><tr><td>-2</td><td>0</td><td>1</td><td>2</td><td>2</td><td>29</td><td></td><td>-12</td><td></td></tr><tr><td>0</td><td>0</td><td>0</td><td>2</td><td>0</td><td>26</td><td></td><td></td><td></td></tr><tr><td>-2</td><td>0</td><td>0</td><td>2</td><td>0</td><td>-22</td><td></td><td></td><td></td></tr><tr><td>0</td><td>0</td><td>-1</td><td>2</td><td>1</td><td>21</td><td></td><td>-10</td><td></td></tr><tr><td>0</td><td>2</td><td>0</td><td>0</td><td>0</td><td>17</td><td>-0.1</td><td></td><td></td></tr><tr><td>2</td><td>0</td><td>-1</td><td>0</td><td>1</td><td>16</td><td></td><td>-8</td><td></td></tr><tr><td>-2</td><td>2</td><td>0</td><td>2</td><td>2</td><td>-16</td><td>0.1</td><td>7</td><td></td></tr><tr><td>0</td><td>1</td><td>0</td><td>0</td><td>1</td><td>-15</td><td></td><td>9</td><td></td></tr><tr><td>-2</td><td>0</td><td>1</td><td>0</td><td>1</td><td>-13</td><td></td><td>7</td><td></td></tr><tr><td>0</td><td>-1</td><td>0</td><td>0</td><td>1</td><td>-12</td><td></td><td>6</td><td></td></tr><tr><td>0</td><td>0</td><td>2</td><td>-2</td><td>0</td><td>11</td><td></td><td></td><td></td></tr><tr><td>2</td><td>0</td><td>-1</td><td>2</td><td>1</td><td>-10</td><td></td><td>5</td><td></td></tr><tr><td>2</td><td>0</td><td>1</td><td>2</td><td>2</td><td>-8</td><td></td><td>3</td><td></td></tr><tr><td>0</td><td>1</td><td>0</td><td>2</td><td>2</td><td>7</td><td></td><td>-3</td><td></td></tr><tr><td>-2</td><td>1</td><td>1</td><td>0</td><td>0</td><td>-7</td><td></td><td></td><td></td></tr><tr><td>0</td><td>-1</td><td>0</td><td>2</td><td>2</td><td>-7</td><td></td><td>3</td><td></td></tr><tr><td>2</td><td>0</td><td>0</td><td>2</td><td>1</td><td>-7</td><td></td><td>3</td><td></td></tr><tr><td>2</td><td>0</td><td>1</td><td>0</td><td>0</td><td>6</td><td></td><td></td><td></td></tr><tr><td>-2</td><td>0</td><td>2</td><td>2</td><td>2</td><td>6</td><td></td><td>-3</td><td></td></tr><tr><td>-2</td><td>0</td><td>1</td><td>2</td><td>1</td><td>6</td><td></td><td>-3</td><td></td></tr><tr><td>2</td><td>0</td><td>-2</td><td>0</td><td>1</td><td>-6</td><td></td><td>3</td><td></td></tr><tr><td>2</td><td>0</td><td>0</td><td>0</td><td>1</td><td>-6</td><td></td><td>3</td><td></td></tr><tr><td>0</td><td>-1</td><td>1</td><td>0</td><td>0</td><td>5</td><td></td><td></td><td></td></tr><tr><td>-2</td><td>-1</td><td>0</td><td>2</td><td>1</td><td>-5</td><td></td><td>3</td><td></td></tr><tr><td>-2</td><td>0</td><td>0</td><td>0</td><td>1</td><td>-5</td><td></td><td>3</td><td></td></tr><tr><td>0</td><td>0</td><td>2</td><td>2</td><td>1</td><td>-5</td><td></td><td>3</td><td></td></tr><tr><td>-2</td><td>0</td><td>2</td><td>0</td><td>1</td><td>4</td><td></td><td></td><td></td></tr></table>

A-13

A-14

<table><tr><td>-2</td><td>1</td><td>0</td><td>2</td><td>1</td><td>4</td><td></td><td></td><td></td></tr><tr><td>0</td><td>0</td><td>1</td><td>-2</td><td>0</td><td>4</td><td></td><td></td><td></td></tr><tr><td>-1</td><td>0</td><td>1</td><td>0</td><td>0</td><td>-4</td><td></td><td></td><td></td></tr><tr><td>-2</td><td>1</td><td>0</td><td>0</td><td>0</td><td>-4</td><td></td><td></td><td></td></tr><tr><td>1</td><td>0</td><td>0</td><td>0</td><td>0</td><td>-4</td><td></td><td></td><td></td></tr><tr><td>0</td><td>0</td><td>1</td><td>2</td><td>0</td><td>3</td><td></td><td></td><td></td></tr><tr><td>0</td><td>0</td><td>-2</td><td>2</td><td>2</td><td>-3</td><td></td><td></td><td></td></tr><tr><td>-1</td><td>-1</td><td>1</td><td>0</td><td>0</td><td>-3</td><td></td><td></td><td></td></tr><tr><td>0</td><td>1</td><td>1</td><td>0</td><td>0</td><td>-3</td><td></td><td></td><td></td></tr><tr><td>0</td><td>-1</td><td>1</td><td>2</td><td>2</td><td>-3</td><td></td><td></td><td></td></tr><tr><td>2</td><td>-1</td><td>-1</td><td>2</td><td>2</td><td>-3</td><td></td><td></td><td></td></tr><tr><td>0</td><td>0</td><td>3</td><td>2</td><td>2</td><td>-3</td><td></td><td></td><td></td></tr><tr><td>2</td><td>-1</td><td>0</td><td>2</td><td>2</td><td>-3</td><td></td><td></td><td></td></tr></table>

A.5. Example

The results for the following site parameters are listed in Table A5.1:

- Date = October 17, 2003. - Time = 12:30:30 Local Standard Time (LST).

- Time zone(TZ) = -7 hours. - Longitude = -105.1786°.

- Latitude = 39.742476°. - Pressure = 820 mbar.

- Elevation = 1830.14 m. - Temperature = 11°C.

- Surface slope = 30°.

- Surface azimuth rotation = -10°.

 $ - \Delta T = 67 $ Seconds.

LST must be changed to UT by subtracting TZ from LST, and changing the date if necessary.

Table A5.1. Results for Example

<table><tr><td>JD</td><td colspan="3">2452930.312847</td></tr><tr><td>L0</td><td>172067561.526586</td><td>L1</td><td>628332010650.051147</td></tr><tr><td>L2</td><td>61368.682493</td><td>L3</td><td>-26.902819</td></tr><tr><td>L4</td><td>-121.279536</td><td>L5</td><td>-0.999999</td></tr><tr><td>L</td><td colspan="3">24.0182616917°</td></tr><tr><td>B0</td><td>-176.502688</td><td>B1</td><td>3.067582</td></tr><tr><td>B</td><td colspan="3">-0.0001011219°</td></tr><tr><td>R0</td><td>99653849.037796</td><td>R1</td><td>100378.567146</td></tr><tr><td>R2</td><td>-1140.953507</td><td>R3</td><td>-141.115419</td></tr><tr><td>R4</td><td>1.232361</td><td></td><td></td></tr><tr><td>R</td><td colspan="3">0.9965422974 AU</td></tr><tr><td>$\Theta$</td><td>204.0182616917°</td><td>$\beta$</td><td>0.0001011219°</td></tr><tr><td>$\Delta\psi$</td><td>-0.00399840°</td><td>$\Delta\varepsilon$</td><td>0.00166657°</td></tr><tr><td>$\varepsilon$</td><td>23.440465°</td><td>$\lambda$</td><td>204.0085519281°</td></tr><tr><td>$\alpha$</td><td>202.22741°</td><td>$\delta$</td><td>-9.31434°</td></tr><tr><td>H</td><td>11.105900°</td><td>H'</td><td>11.10629°</td></tr><tr><td>$\alpha'$</td><td>202.22704°</td><td>$\delta'$</td><td>-9.316179°</td></tr><tr><td>$\theta$</td><td>50.11162°</td><td>$\phi$</td><td>194.34024°</td></tr><tr><td>I</td><td>25.18700°</td><td>M</td><td>205.8971722516°</td></tr><tr><td>E</td><td>14.641503 minutes</td><td>Transit</td><td>18:46:04.97 UT</td></tr><tr><td>Sunrise</td><td>13:12:43.46 UT</td><td>Sunset</td><td>00:20:19.19 UT</td></tr></table>

A-15

A-16

A.6. C source code for SPA

NREL has developed a C source code for the Solar Position Algorithm. It is available for download at:

http://www.nrel.gov/midc/spa/

NREL also has other related solar models and tools that might be of interest:

http://www.nrel.gov/rredc/models_tools.html

A-17

<table><tr><td colspan="3">REPORT DOCUMENTATION PAGE</td><td>Form Approved OMB NO. 0704-0188</td></tr><tr><td colspan="4">Public reporting burden for this collection of information is estimated to average 1 hour per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to Washington Headquarters Services, Directorate for Information Operations and Reports, 1215 Jefferson Davis Highway, Suite 1204, Arlington, VA 22202-4302, and to the Office of Management and Budget, Paperwork Reduction Project (0704-0188), Washington, DC 20503.</td></tr><tr><td>1. AGENCY USE ONLY (Leave blank)</td><td>2. REPORT DATE Revised January 2008</td><td colspan="2">3. REPORT TYPE AND DATES COVERED Technical Report</td></tr><tr><td colspan="3">4. TITLE AND SUBTITLE Solar Position Algorithm for Solar Radiation Applications</td><td rowspan="3">5. FUNDING NUMBERS WU1D5600</td></tr><tr><td colspan="3">6. AUTHOR(S)</td></tr><tr><td colspan="3">Ibrahim Reda &amp; Afshin Andreas</td></tr><tr><td colspan="3">7. PERFORMING ORGANIZATION NAME(S) AND ADDRESS(ES) National Renewable Energy Laboratory 1617 Cole Blvd. Golden, CO 80401-3393</td><td>8. PERFORMING ORGANIZATION REPORT NUMBER NREL/TP-560-34302</td></tr><tr><td colspan="3">9. SPONSORING/MONITORING AGENCY NAME(S) AND ADDRESS(ES)</td><td>10. SPONSORING/MONITORING AGENCY REPORT NUMBER</td></tr><tr><td colspan="4">11. SUPPLEMENTARY NOTES</td></tr><tr><td colspan="4">NREL Technical Monitor: Ibrahim Reda</td></tr><tr><td colspan="3">12a. DISTRIBUTION/AVAILABILITY STATEMENT National Technical Information Service U.S. Department of Commerce 5285 Port Royal Road Springfield, VA 22161</td><td>12b. DISTRIBUTION CODE</td></tr><tr><td colspan="4">13. ABSTRACT (Maximum 200 words)</td></tr><tr><td colspan="4">1. This report is a step-by-step procedure for implementing an algorithm to calculate the solar zenith and azimuth angles in the period from the year -2000 to 6000, with uncertainties of  $\pm 0.0003$. It is written in a step-by-step format to simplify otherwise complicated steps, with a focus on the sun instead of the planets and stars in general. The algorithm is written in such a way to accommodate solar radiation applications.</td></tr><tr><td rowspan="2" colspan="3">14. SUBJECT TERMS algorithm; solar position algorithm; solar radiation; solar radiation applications; solar zenith angles; solar azimuth angles</td><td>15. NUMBER OF PAGES</td></tr><tr><td>16. PRICE CODE</td></tr><tr><td>17. SECURITY CLASSIFICATION OF REPORT Unclassified</td><td>18. SECURITY CLASSIFICATION OF THIS PAGE Unclassified</td><td>19. SECURITY CLASSIFICATION OF ABSTRACT Unclassified</td><td>20. LIMITATION OF ABSTRACT UL</td></tr></table>

NSN 7540-01-280-5500

Standard Form 298 (Rev. 2-89)

Prescribed by ANSI Std. Z39-18

298-102

