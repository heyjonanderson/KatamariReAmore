/* The menus, the King's texts, pause, and results. Laid out in the art's own 480 x 320 like menu.html, and scaled to the window. Buttons are drawn and tested in one go every frame */
#ifndef KUI_H
#define KUI_H
#include "ksave.h"
#include "ksound.h"
#include "kstr.h"
#include "ktext.h"
enum { KS_LOGO, KS_TITLE, KS_PACK, KS_STAGE, KS_MODE, KS_KING, KS_PLAY, KS_RESULT, KS_STORY, KS_EXTRA, KS_RECORDS, KS_ALBUM, KS_OPTIONS, KS_XSEL };
enum { KC_NONE, KC_START, KC_RESTART, KC_LEAVE, KC_STOP, KC_QUIT, KC_LANG, KC_OPTIONS, KC_FULL, KC_REPORT };      /* what the host has to do: start P-less stage and mode, start again, leave the run, end an Exact Size or Eternal run, close the program, load the texts of the new language */
enum { KA_NONE, KA_UP, KA_DOWN, KA_LEFT, KA_RIGHT, KA_OK, KA_BACK, KA_PAUSE, KA_STOP, KA_PAGEUP, KA_PAGEDOWN, KA_HIDE /* KA_PAUSE without a sound: the window is no longer in front */, KA_ESC /* pause in a run, back in the menus, quit on the title */ };
enum { KB_UP, KB_DOWN, KB_LEFT, KB_RIGHT, KB_DASH, KB_TURN, KB_LOOK, KB_STOP, KB_PAUSE, KB_AGAIN, KB_SOUND, KB_EYES, KB_N };   /* what keys and buttons do (KKeys in pad.js) */
enum { KB_MOUSE = 1000, KB_EMPTY = -1, KB_CANCEL = -2 };                         /* a key is SDL's scancode, or KB_MOUSE and the mouse button; a gamepad button has the browser's number */
typedef struct KUi KUi;
KUi *kui_open(KDraw *D, KText *T, KFiles *f, KSound *A, KSave *V, KStr *K, const char *resDir);
void kui_strings(KUi *U, KStr *K);
int  kui_language(const KUi *U);                                               /* with KC_LANG: the language that was chosen */
void kui_lose(KUi *U);                                                        /* the graphics context is gone (Android): before the old KDraw is closed */
void kui_regain(KUi *U, KDraw *D, KText *T, const char *res);                /* and after there is a new one */
void kui_act(KUi *U, int action);                                              /* keyboard or gamepad */
void kui_lift(KUi *U);                                                         /* a finger left the screen */
void kui_mouse(KUi *U, double x, double y, int down);                          /* pixels; down 1 for a press */
int  kui_onTab(const KUi *U, double x, double y);                               /* pixels: is this the red pause tab of a run? */
void kui_goto(KUi *U, int screen);
void kui_ready(KUi *U);                                       /* loads what the end of a run shows, before the run */
int  kui_screen(const KUi *U);
int  kui_paused(const KUi *U);
void kui_where(const KUi *U, char *o, size_t n);                              /* for the test script: the screen and what is open on it */
int  kui_holds(const KUi *U);                                                  /* 1 while the King talks over the stage: the run waits */
int kui_intro(const KUi *U);                                  /* the King will open the next stage */
int  kui_volume(const KUi *U, int effects);                   /* the player's mix, 0 to 10 */
int  kui_mixing(const KUi *U);                                /* the Sound page is open: the music is heard as loud as in the game */
void kui_again(KUi *U);                                       /* the R key: a new try, with the King */
void kui_hud(KUi *U, const KPlay *P, int w, int h, double density);             /* the goal and the number of objects under the size */
void kui_options(const KUi *U, KPlay *P);                                      /* the saved options into a run; for KC_OPTIONS and before a start */
int  kui_covers(const KUi *U);                                                 /* 1 when the stage behind it is not visible */
unsigned kui_picture(KDraw *D, const char *res, const char *name);             /* a picture from the folder res */
int  kui_draw(KUi *U, KPlay *P, int w, int h, double dt);                      /* the whole screen, or what goes over a run. Returns a KC_ command */
void kui_window(KUi *U, int full);                                             /* 1 in full screen, 0 in a window, -1 on a phone or tablet: there is no switch for it and no Quit Game */
void kui_report(const KUi *U, const KPlay *P, char *out, size_t n);             /* the text of a bug report; for KC_REPORT, which puts it on the clipboard */
int  kui_bound(const KUi *U, int act, int slot);                               /* slot 0 and 1: keys, 2 and 3: gamepad. KB_EMPTY: none */
int  kui_boundTo(const KUi *U, int v, int pad);                                /* what it does, or -1 */
int  kui_waits(const KUi *U);                                                  /* 1: the next key or mouse button is a new one, 2: the next gamepad button */
void kui_bind(KUi *U, int v);                                                  /* that one, KB_EMPTY, or KB_CANCEL */
void kui_namer(KUi *U, const char *(*name)(int key));                          /* what is written on a key */
void kui_choice(const KUi *U, int *stage, int *mode);                          /* for KC_START */
#endif
