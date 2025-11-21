# Retirement Investment Game

Learn how to manage your retirement investments!

## How it is made

This is a program implemented using HTML Canvas and static assets that can be run entirely in a browser. The program is designed for desktop computers and usability is not guaranteed for mobile browsers.

### Development mode

The project includes a NodeJS program needed for serving the static assets. To run the program and hot-reload the project in a browser, run:

```
yarn # this installs the project dependencies
yarn dev # this opens the program in a browser
```

## Game purpose

You play as a Tooth Fairy who visits homes to collect baby teeth left under pillows. The game runs entirely in the browser and uses a simple 2D canvas view with stylized artwork.

There are two counts you manage during a shift:
- Bag: teeth currently in your bag. This increases when you collect a tooth from a house and resets to 0 when you visit the cart and deliver them.
- Delivered: total teeth you have successfully delivered to the cart. Only delivered teeth count toward final earnings.

Gameplay overview

- A single employment shift (night) lasts 2 minutes. The timer continues across scenes and does not reset when you change scenes.
- Scenes: each scene contains a row (or multiple rows) of houses. Houses with a visible nightlight contain a tooth you can collect.
- Scene progression: you may press the Spacebar while touching the cart (cart is vertically centered in the street, 40px from the left edge) to deliver any teeth in your bag and move to the next scene. The cart will ride off to the left and a new scene will be generated. Scenes loop indefinitely; each new scene increases the number of houses and reduces the chance of a nightlight appearing (up to a hard cap of 50 houses).

Controls and input

- Movement: Arrow keys or WASD.
- Collect / Interact: Spacebar. You must be touching a house with a nightlight to collect that tooth (touch collision). Press Spacebar while touching the cart to deliver your bag and advance scenes.
- Spacebar input is debounced/throttled in the game: pressing Space registers for a short (0.1s) active window and holding the key will not repeatedly trigger actions.

Scoring

- Only `Delivered` teeth are used to compute earnings at the end of the night.
- Earnings are shown when the timer reaches 0 (the night ends immediately even if mid-scene). If you have teeth in your bag when the timer expires, those teeth are not counted unless they were delivered before time ran out.

HUD

- The in-game HUD shows:
	- Time remaining
	- Bag (current teeth in bag)
	- Delivered (teeth delivered so far)

Developer notes

- The cart is placed at `x = 40` (40px from the left edge) and vertically centered within the street area.
- The scene generator enforces a maximum of 50 houses per scene and lays houses out in rows of up to 10 columns.

How to play

- Movement: Arrow keys or WASD
- Collect: Spacebar (when touching a house with a nightlight)
- Deliver & advance: Move to the cart and press Spacebar

Note: this project uses Unix line endings.