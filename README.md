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

You  play as a Tooth Fairy. Your job is to visit homes in a neighborhood and collect baby teeth that have been left under pillows of children. For every tooth you collect and return to your employer, you earn income.

This is a two-dimensional game where you control a rudimentally-animated character that visits different scenes with homes along a street. The artwork is inspired based on children's paintings. Any home that has a visible nightlight in a room window has a room with a tooth under a child's pillow.

Your employment shift is a single night, after which time you earn your income. In the game, a single night lasts 2 minutes, so make sure you move through your tasks efficiently.

Move your character around using the arrow keys or WASD. When you touch a house that has a nightlight, press the Spacebar to collect the tooth. After you have collected teeth in the current scene, you can press the Spacebar while touching the cart (located vertically centered in the street, 40px from the left edge) to change to the next scene and collect more teeth. The timer does not reset between scenes; your total teeth count persists across scenes and earnings are tallied at the end of the shift.

## How to play

- Movement: Arrow keys or WASD
- Collect: Spacebar (when touching a house with a nightlight)
- Proceed to next scene: Move to the cart and press Spacebar

Note: this project uses Unix line endings.